package api

import (
	"net/http"

	"github.com/quanttide/qtrecurit-provider/internal/version"
)

func Health(w http.ResponseWriter, r *http.Request) {
	// version 与镜像 tag 同源（构建时经 ldflags 注入），发布验收回读比对用。
	WriteJSON(w, map[string]string{"status": "ok", "version": version.Version}, http.StatusOK)
}
