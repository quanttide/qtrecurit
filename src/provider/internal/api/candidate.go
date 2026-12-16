package api

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"github.com/quanttide/qtrecurit-provider/internal/model"
	"github.com/quanttide/qtrecurit-provider/internal/store"
)

// CandidateHandler 提供候选人档案 API（内部）。
// Lite 不再自查询、不再凭查询凭证访问；读写均经管理员认证。
type CandidateHandler struct {
	store store.Store
}

func NewCandidateHandler(st store.Store) *CandidateHandler {
	return &CandidateHandler{store: st}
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

	now := time.Now().UTC().Format(time.RFC3339)
	cand.CreatedAt = now
	cand.UpdatedAt = now
	if cand.Records == nil {
		cand.Records = []model.Record{}
	}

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
	if !h.saveCandidate(w, cand) {
		return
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
	WriteJSON(w, cand, http.StatusOK)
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
	if cand.Records == nil {
		cand.Records = []model.Record{}
	}

	if !h.saveCandidate(w, cand) {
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
