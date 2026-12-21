package api

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"github.com/quanttide/qtrecurit-provider/internal/model"
	"github.com/quanttide/qtrecurit-provider/internal/store"
)

// ApplicationHandler 提供申请提交、本人查询与内部管理 API。
//
// POST /applications 公开，供 Lite 申请表单直接提交，并回显一次性查询凭证 queryToken；
// 本人凭 ?token= 可读自己的那一条申请（凭证错、缺或 id 不存在一律同一个 404）；
// 列表、详情（无 token 时）、审核状态更新与删除需要管理员认证。
type ApplicationHandler struct {
	store store.Store
}

func NewApplicationHandler(st store.Store) *ApplicationHandler {
	return &ApplicationHandler{store: st}
}

var (
	allowedModes      = map[string]bool{"标准模式": true, "众包模式": true, "课堂模式": true}
	allowedInternsips = map[string]bool{"正式实习": true, "教学实习": true}
	allowedJobTypes   = map[string]bool{"技术类": true, "产品类": true, "市场类": true, "职能类": true, "管理类": true}
	allowedDirections = map[string]bool{"量潮数据": true, "量潮课堂": true, "量潮云": true, "量潮咨询": true}
	allowedStatuses   = map[string]bool{"submitted": true, "reviewing": true, "accepted": true, "rejected": true}
)

// createApplicationResponse 是公开提交的响应：申请正文保持原字段，
// 另外附带只回显这一次的本人查询凭证 queryToken。
type createApplicationResponse struct {
	Application model.Application `json:"application"`
	QueryToken  string            `json:"queryToken"`
}

// CreateApplication 接收 Lite 表单提交。服务端字段（id/status/review_note/时间戳）始终由服务端生成；
// 成功后回显一次性查询凭证，供报名者本人读取这条申请。
func (h *ApplicationHandler) CreateApplication(w http.ResponseWriter, r *http.Request) {
	var app model.Application
	if err := json.NewDecoder(r.Body).Decode(&app); err != nil {
		WriteError(w, "INVALID_INPUT", "invalid request body", http.StatusBadRequest)
		return
	}

	normalizeApplication(&app)
	if msg := validateApplication(app); msg != "" {
		WriteError(w, "VALIDATION_ERROR", msg, http.StatusBadRequest)
		return
	}

	token, err := newQueryToken()
	if err != nil {
		slog.Error("generate query token", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to create application", http.StatusInternalServerError)
		return
	}

	now := time.Now().UTC().Format(time.RFC3339)
	app.ID = ""
	app.Status = "submitted"
	app.ReviewNote = ""
	app.CreatedAt = now
	app.UpdatedAt = now

	data, err := json.Marshal(app)
	if err != nil {
		slog.Error("encode application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return
	}
	id, err := h.store.Create("applications", data)
	if err != nil {
		slog.Error("create application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to create application", http.StatusInternalServerError)
		return
	}
	app.ID = id
	if !h.saveApplication(w, app) {
		return
	}
	if err := saveQueryToken(h.store, app.ID, token); err != nil {
		slog.Error("save query token", "error", err)
		if delErr := h.store.Delete("applications", app.ID); delErr != nil {
			slog.Error("rollback application", "error", delErr)
		}
		WriteError(w, "INTERNAL_ERROR", "failed to create application", http.StatusInternalServerError)
		return
	}
	WriteJSON(w, createApplicationResponse{Application: app, QueryToken: token}, http.StatusCreated)
}

// ListApplications 返回申请列表，支持 ?mode= 与 ?status= 过滤。
func (h *ApplicationHandler) ListApplications(w http.ResponseWriter, r *http.Request) {
	data, err := h.store.List("applications")
	if err != nil {
		slog.Error("list applications", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to list applications", http.StatusInternalServerError)
		return
	}
	var applications []model.Application
	if err := json.Unmarshal(data, &applications); err != nil {
		slog.Error("parse applications", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse applications", http.StatusInternalServerError)
		return
	}
	if applications == nil {
		applications = []model.Application{}
	}
	mode := strings.TrimSpace(r.URL.Query().Get("mode"))
	status := strings.TrimSpace(r.URL.Query().Get("status"))
	if mode != "" || status != "" {
		filtered := make([]model.Application, 0, len(applications))
		for _, app := range applications {
			if mode != "" && app.Mode != mode {
				continue
			}
			if status != "" && app.Status != status {
				continue
			}
			filtered = append(filtered, app)
		}
		applications = filtered
	}
	WriteJSON(w, applications, http.StatusOK)
}

func (h *ApplicationHandler) GetApplication(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("applications", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	var app model.Application
	if err := json.Unmarshal(data, &app); err != nil {
		slog.Error("parse application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse application", http.StatusInternalServerError)
		return
	}
	WriteJSON(w, app, http.StatusOK)
}

// GetApplicationByQueryToken 是报名者本人查询：凭创建时回显的 queryToken 读自己的那一条申请。
// 凭证错、凭证空、凭证不属于该 id、或 id 不存在，一律回同一个 404（同形同体），
// 不泄露「id 存不存在」或「凭证对不对」。
func (h *ApplicationHandler) GetApplicationByQueryToken(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	token := r.URL.Query().Get("token")

	storedHash, err := lookupQueryTokenHash(h.store, id)
	if err != nil {
		slog.Error("lookup query token", "error", err)
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	if !queryTokenMatches(token, storedHash) {
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	data, err := h.store.Get("applications", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	var app model.Application
	if err := json.Unmarshal(data, &app); err != nil {
		slog.Error("parse application", "error", err)
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	WriteJSON(w, app, http.StatusOK)
}

// UpdateApplication 只允许更新审核状态与审核备注，申请正文不可改写。
func (h *ApplicationHandler) UpdateApplication(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	data, err := h.store.Get("applications", id)
	if err != nil {
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	var app model.Application
	if err := json.Unmarshal(data, &app); err != nil {
		slog.Error("parse application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to parse application", http.StatusInternalServerError)
		return
	}

	var req struct {
		Status     *string `json:"status"`
		ReviewNote *string `json:"review_note"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, "INVALID_INPUT", "invalid request body", http.StatusBadRequest)
		return
	}
	if req.Status != nil {
		status := strings.TrimSpace(*req.Status)
		if !allowedStatuses[status] {
			WriteError(w, "VALIDATION_ERROR", "invalid status", http.StatusBadRequest)
			return
		}
		app.Status = status
	}
	if req.ReviewNote != nil {
		app.ReviewNote = strings.TrimSpace(*req.ReviewNote)
	}
	app.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if !h.saveApplication(w, app) {
		return
	}
	WriteJSON(w, app, http.StatusOK)
}

func (h *ApplicationHandler) DeleteApplication(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := h.store.Delete("applications", id); err != nil {
		WriteError(w, "NOT_FOUND", "application not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *ApplicationHandler) saveApplication(w http.ResponseWriter, app model.Application) bool {
	payload, err := json.Marshal(app)
	if err != nil {
		slog.Error("encode application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to encode data", http.StatusInternalServerError)
		return false
	}
	if err := h.store.Update("applications", app.ID, payload); err != nil {
		slog.Error("update application", "error", err)
		WriteError(w, "INTERNAL_ERROR", "failed to update application", http.StatusInternalServerError)
		return false
	}
	return true
}

func normalizeApplication(app *model.Application) {
	app.Mode = strings.TrimSpace(app.Mode)
	app.Name = strings.TrimSpace(app.Name)
	app.Email = strings.TrimSpace(app.Email)
	app.School = strings.TrimSpace(app.School)
	app.InternshipType = strings.TrimSpace(app.InternshipType)
	if app.InternshipType == "" {
		app.InternshipType = "正式实习"
	}
	app.JobType = strings.TrimSpace(app.JobType)
	if app.JobType == "" {
		app.JobType = "技术类"
	}
	app.JobTitle = strings.TrimSpace(app.JobTitle)

	plan := &app.WorkPlan
	plan.Task = strings.TrimSpace(plan.Task)
	plan.Approach = strings.TrimSpace(plan.Approach)
	plan.Support = strings.TrimSpace(plan.Support)
	if plan.Support == "" {
		plan.Support = "不需要，独立完成"
	}
	plan.Split = strings.TrimSpace(plan.Split)
	plan.Course = strings.TrimSpace(plan.Course)
	plan.Customers = strings.TrimSpace(plan.Customers)
	plan.Channels = strings.TrimSpace(plan.Channels)
	plan.Plan = strings.TrimSpace(plan.Plan)
	plan.Output = strings.TrimSpace(plan.Output)
	plan.Deadline = strings.TrimSpace(plan.Deadline)
	for i := range plan.Directions {
		plan.Directions[i] = strings.TrimSpace(plan.Directions[i])
	}
}

func validateApplication(app model.Application) string {
	if app.Mode == "" {
		return "mode is required"
	}
	if !allowedModes[app.Mode] {
		return "invalid mode"
	}
	if app.Name == "" {
		return "name is required"
	}
	if app.Email == "" {
		return "email is required"
	}
	if addr, err := mail.ParseAddress(app.Email); err != nil || addr.Address != app.Email {
		return "invalid email"
	}
	if !allowedInternsips[app.InternshipType] {
		return "invalid internship_type"
	}
	if !allowedJobTypes[app.JobType] {
		return "invalid job_type"
	}

	plan := app.WorkPlan
	switch app.Mode {
	case "标准模式":
		if len(plan.Directions) == 0 {
			return "directions is required"
		}
		for _, direction := range plan.Directions {
			if !allowedDirections[direction] {
				return "invalid direction"
			}
		}
		if plan.Task == "" {
			return "task is required"
		}
	case "众包模式":
		if plan.Course == "" {
			return "course is required"
		}
		if plan.ExpectedReferrals <= 0 {
			return "expected_referrals must be positive"
		}
	case "课堂模式":
		if plan.Course == "" {
			return "course is required"
		}
		if plan.Output == "" {
			return "output is required"
		}
	}
	return ""
}
