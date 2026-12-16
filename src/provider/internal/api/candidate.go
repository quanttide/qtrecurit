package api

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/quanttide/qtrecurit-provider/internal/model"
	"github.com/quanttide/qtrecurit-provider/internal/store"
)

// CandidateHandler 提供候选人档案 API。
//
// 内部写入：CLI 采集结果通过 API 写入（评估记录 + 信任记录同构契约）。
// 候选人查询：GET /me 或 GET /candidates/{id} 凭查询凭证（Authorization: Bearer）
// 查看自己的档案；路径不带 id 时用 /me（凭证即身份，推荐 Lite 使用）。
type CandidateHandler struct {
	store         store.Store
	queryTokenTTL time.Duration
}

func NewCandidateHandler(st store.Store, queryTokenTTL time.Duration) *CandidateHandler {
	return &CandidateHandler{store: st, queryTokenTTL: queryTokenTTL}
}

func (h *CandidateHandler) ListCandidates(w http.ResponseWriter, r *http.Request) {
	data, err := h.store.List("candidates")
	if err != nil {
		slog.Error("list candidates", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to list candidates", http.StatusInternalServerError)
		return
	}
	var candidates []model.Candidate
	if err := json.Unmarshal(data, &candidates); err != nil {
		slog.Error("parse candidates", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidates", http.StatusInternalServerError)
		return
	}
	// 按目标岗位过滤：Studio 按岗位看「谁在这条跑道上」；过滤是查询不是匹配，空结果返回 []
	if position := r.URL.Query().Get("position"); position != "" {
		filtered := make([]model.Candidate, 0, len(candidates))
		for _, cand := range candidates {
			if cand.Position == position {
				filtered = append(filtered, cand)
			}
		}
		candidates = filtered
	}
	WriteJSON(w, candidates, http.StatusOK)
}

func (h *CandidateHandler) CreateCandidate(w http.ResponseWriter, r *http.Request) {
	var cand model.Candidate
	if err := json.NewDecoder(r.Body).Decode(&cand); err != nil {
		WriteError(w, "INVALID_INPUT", "invalid request body", http.StatusBadRequest)
		return
	}
	if cand.Name == "" {
		WriteError(w, "VALIDATION_ERROR", "name is required", http.StatusBadRequest)
		return
	}

	now := time.Now().UTC()
	cand.CreatedAt = now.Format(time.RFC3339)
	cand.UpdatedAt = cand.CreatedAt
	// 查询凭证由 Provider 签发，客户端不可自定；带签发时间与过期时间。
	cand.QueryToken = generateQueryToken()
	cand.QueryTokenIssuedAt = cand.CreatedAt
	cand.QueryTokenExpiresAt = now.Add(h.queryTokenTTL).Format(time.RFC3339)
	cand.QueryTokenRevokedAt = ""

	data, err := json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}

	id, err := h.store.Create("candidates", data)
	if err != nil {
		slog.Error("create candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to create candidate", http.StatusInternalServerError)
		return
	}

	cand.ID = id
	data, err = json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate with id", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}
	if err := h.store.Update("candidates", id, data); err != nil {
		slog.Error("persist candidate id", "error", err)
	}

	WriteJSON(w, cand, http.StatusCreated)
}

func (h *CandidateHandler) GetCandidate(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("candidates", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	var cand model.Candidate
	if err := json.Unmarshal(data, &cand); err != nil {
		slog.Error("parse candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidate", http.StatusInternalServerError)
		return
	}
	// 候选人凭查询凭证查看自己的档案；凭证无效、过期或已撤销一律 401。
	if ok, code := queryTokenStatus(cand, bearerToken(r), time.Now().UTC()); !ok {
		WriteError(w, code, "invalid query token", http.StatusUnauthorized)
		return
	}
	WriteJSON(w, sanitizeCandidate(cand), http.StatusOK)
}

// GetMe 供候选人只凭查询凭证查看自己的档案（GET /me）。
// 凭证即身份，无需知道候选人 id；无效或未命中一律 401。
func (h *CandidateHandler) GetMe(w http.ResponseWriter, r *http.Request) {
	cand, ok := h.candidateByToken(w, r)
	if !ok {
		return
	}
	WriteJSON(w, sanitizeCandidate(cand), http.StatusOK)
}

// SetMyPosition 供候选人设置或清空自己的目标岗位（PUT /me/position）。
// 目标岗位必须存在（positions 集合）；传空字符串表示清空。
func (h *CandidateHandler) SetMyPosition(w http.ResponseWriter, r *http.Request) {
	cand, ok := h.candidateByToken(w, r)
	if !ok {
		return
	}

	var req struct {
		Position *string `json:"position"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Position == nil {
		WriteError(w, "INVALID_INPUT", "position is required", http.StatusBadRequest)
		return
	}
	position := strings.TrimSpace(*req.Position)
	if position != "" {
		if _, err := h.store.Get("positions", position); err != nil {
			WriteError(w, "NOT_FOUND", "position not found", http.StatusNotFound)
			return
		}
	}

	cand.Position = position
	cand.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if !h.saveCandidate(w, cand) {
		return
	}
	WriteJSON(w, sanitizeCandidate(cand), http.StatusOK)
}

// SubmitMyRecord 供候选人提交一条证据记录（POST /me/records）。
// 源与状态由 Provider 固定为「候选人提交 / submitted」，提交后交由甲方评估更新。
func (h *CandidateHandler) SubmitMyRecord(w http.ResponseWriter, r *http.Request) {
	cand, ok := h.candidateByToken(w, r)
	if !ok {
		return
	}

	var req struct {
		Type        string `json:"type"`
		Title       string `json:"title"`
		Description string `json:"description"`
		Date        string `json:"date"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, "INVALID_INPUT", "invalid request body", http.StatusBadRequest)
		return
	}
	req.Type = strings.TrimSpace(req.Type)
	req.Title = strings.TrimSpace(req.Title)
	if req.Type == "" || req.Title == "" {
		WriteError(w, "VALIDATION_ERROR", "type and title are required", http.StatusBadRequest)
		return
	}

	now := time.Now().UTC()
	date := strings.TrimSpace(req.Date)
	if date == "" {
		date = now.Format("2006-01-02")
	}
	record := model.Record{
		Type:        req.Type,
		Title:       req.Title,
		Description: strings.TrimSpace(req.Description),
		Date:        date,
		Source:      "候选人提交",
		Status:      "submitted",
	}
	cand.Records = append(cand.Records, record)
	cand.UpdatedAt = now.Format(time.RFC3339)
	if !h.saveCandidate(w, cand) {
		return
	}
	WriteJSON(w, sanitizeCandidate(cand), http.StatusCreated)
}

// candidateByToken 用查询凭证解析当前候选人并校验凭证状态。
func (h *CandidateHandler) candidateByToken(w http.ResponseWriter, r *http.Request) (model.Candidate, bool) {
	token := bearerToken(r)
	if token == "" {
		WriteError(w, "UNAUTHORIZED", "invalid query token", http.StatusUnauthorized)
		return model.Candidate{}, false
	}

	data, err := h.store.List("candidates")
	if err != nil {
		slog.Error("list candidates", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to list candidates", http.StatusInternalServerError)
		return model.Candidate{}, false
	}
	var candidates []model.Candidate
	if err := json.Unmarshal(data, &candidates); err != nil {
		slog.Error("parse candidates", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidates", http.StatusInternalServerError)
		return model.Candidate{}, false
	}
	for _, cand := range candidates {
		if tokenEqual(token, cand.QueryToken) {
			if ok, code := queryTokenStatus(cand, token, time.Now().UTC()); !ok {
				WriteError(w, code, "invalid query token", http.StatusUnauthorized)
				return model.Candidate{}, false
			}
			return cand, true
		}
	}
	WriteError(w, "UNAUTHORIZED", "invalid query token", http.StatusUnauthorized)
	return model.Candidate{}, false
}

func (h *CandidateHandler) saveCandidate(w http.ResponseWriter, cand model.Candidate) bool {
	payload, err := json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return false
	}
	if err := h.store.Update("candidates", cand.ID, payload); err != nil {
		slog.Error("update candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to update candidate", http.StatusInternalServerError)
		return false
	}
	return true
}

// RotateQueryToken 重新签发查询凭证：旧凭证立即失效，返回新凭证（只此一次）。
func (h *CandidateHandler) RotateQueryToken(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("candidates", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	var cand model.Candidate
	if err := json.Unmarshal(data, &cand); err != nil {
		slog.Error("parse candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidate", http.StatusInternalServerError)
		return
	}

	now := time.Now().UTC()
	cand.QueryToken = generateQueryToken()
	cand.QueryTokenIssuedAt = now.Format(time.RFC3339)
	cand.QueryTokenExpiresAt = now.Add(h.queryTokenTTL).Format(time.RFC3339)
	cand.QueryTokenRevokedAt = ""
	cand.UpdatedAt = cand.QueryTokenIssuedAt

	payload, err := json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}
	if err := h.store.Update("candidates", id, payload); err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	WriteJSON(w, cand, http.StatusOK)
}

// RevokeQueryToken 撤销当前查询凭证；重复撤销幂等。
func (h *CandidateHandler) RevokeQueryToken(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("candidates", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	var cand model.Candidate
	if err := json.Unmarshal(data, &cand); err != nil {
		slog.Error("parse candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidate", http.StatusInternalServerError)
		return
	}

	now := time.Now().UTC().Format(time.RFC3339)
	cand.QueryTokenRevokedAt = now
	cand.UpdatedAt = now

	payload, err := json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}
	if err := h.store.Update("candidates", id, payload); err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// sanitizeCandidate 去掉查询凭证，避免在候选人自查询响应里回显凭证。
func sanitizeCandidate(cand model.Candidate) model.Candidate {
	cand.QueryToken = ""
	return cand
}

// tokenEqual 用常量时间比较查询凭证。
func tokenEqual(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}

// queryTokenStatus 校验查询凭证：匹配、未撤销、未过期。
// 空 ExpiresAt 表示旧数据未设过期时间（兼容）。
func queryTokenStatus(cand model.Candidate, token string, now time.Time) (bool, string) {
	if token == "" || !tokenEqual(token, cand.QueryToken) {
		return false, "UNAUTHORIZED"
	}
	if cand.QueryTokenRevokedAt != "" {
		return false, "QUERY_TOKEN_REVOKED"
	}
	if cand.QueryTokenExpiresAt != "" {
		expiresAt, err := time.Parse(time.RFC3339, cand.QueryTokenExpiresAt)
		if err != nil || !now.Before(expiresAt) {
			return false, "QUERY_TOKEN_EXPIRED"
		}
	}
	return true, ""
}

func (h *CandidateHandler) UpdateCandidate(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("candidates", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	var existing model.Candidate
	if err := json.Unmarshal(data, &existing); err != nil {
		slog.Error("parse candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse candidate", http.StatusInternalServerError)
		return
	}

	var cand model.Candidate
	if err := json.NewDecoder(r.Body).Decode(&cand); err != nil {
		WriteError(w, "INVALID_INPUT", "invalid request body", http.StatusBadRequest)
		return
	}
	cand.ID = id
	cand.CreatedAt = existing.CreatedAt
	cand.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	// 查询凭证生命周期只由签发/撤销接口管理，普通更新不覆盖。
	cand.QueryToken = existing.QueryToken
	cand.QueryTokenIssuedAt = existing.QueryTokenIssuedAt
	cand.QueryTokenExpiresAt = existing.QueryTokenExpiresAt
	cand.QueryTokenRevokedAt = existing.QueryTokenRevokedAt

	payload, err := json.Marshal(cand)
	if err != nil {
		slog.Error("encode candidate", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}
	if err := h.store.Update("candidates", id, payload); err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	WriteJSON(w, cand, http.StatusOK)
}

func (h *CandidateHandler) DeleteCandidate(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := h.store.Delete("candidates", id); err != nil {
		WriteError(w, "NOT_FOUND", "candidate not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// generateQueryToken 生成查询凭证：32 字节随机十六进制串。
func generateQueryToken() string {
	b := make([]byte, 32)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// bearerToken 从 Authorization: Bearer <token> 头中提取凭证。
func bearerToken(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if !strings.HasPrefix(h, "Bearer ") {
		return ""
	}
	return strings.TrimSpace(strings.TrimPrefix(h, "Bearer "))
}
