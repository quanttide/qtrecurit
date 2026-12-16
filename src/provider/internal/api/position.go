package api

import (
	"net/http"

	"github.com/quanttide/qtrecurit-provider/internal/model"
	"github.com/quanttide/qtrecurit-provider/internal/store"
)

// PositionHandler 提供岗位只读 API（证据目标面：走哪条考核路径、认什么证据）。
type PositionHandler struct {
	store store.Store
}

func NewPositionHandler(st store.Store) *PositionHandler {
	return &PositionHandler{store: st}
}

func (h *PositionHandler) ListPositions(w http.ResponseWriter, r *http.Request) {
	var positions []model.Position
	list(w, h.store, "positions", &positions)
}

func (h *PositionHandler) GetPosition(w http.ResponseWriter, r *http.Request) {
	var position model.Position
	get(w, r, h.store, "positions", &position)
}
