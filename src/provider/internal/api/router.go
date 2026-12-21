package api

import (
	"net/http"
	"strings"

	"github.com/quanttide/qtrecurit-provider/internal/store"
	"github.com/quanttide/quanttide-auth-toolkit/packages/go/pkg/identity"
)

// Options 是路由层运行选项：跨域白名单与内部端点鉴权。
type Options struct {
	// CORSOrigins 是允许跨域访问的浏览器来源（Lite 等站点的 Origin），空则不下发 CORS 头。
	CORSOrigins []string
	// Auth 是 qtcloud-auth 身份云客户端；内部端点经 /userinfo 核对 role=admin。
	Auth *identity.Client
}

// NewRouter 组装全部路由与中间件。路径不带 /api/v1 之类版本前缀。
func NewRouter(st store.Store, opts Options) http.Handler {
	policyHandler := NewPolicyHandler(st)
	criterionHandler := NewCriterionHandler(st)
	positionHandler := NewPositionHandler(st)
	applicationHandler := NewApplicationHandler(st)
	candidateHandler := NewCandidateHandler(st)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", Health)

	// 政策与筛选标准只读 API（透明公开，无需登录）
	mux.HandleFunc("GET /policies", policyHandler.ListPolicies)
	mux.HandleFunc("GET /policies/{id}", policyHandler.GetPolicy)
	mux.HandleFunc("GET /criteria", criterionHandler.ListCriteria)
	mux.HandleFunc("GET /criteria/{id}", criterionHandler.GetCriterion)

	// 岗位只读 API（后台数据保留，Lite 不再读取）
	mux.HandleFunc("GET /positions", positionHandler.ListPositions)
	mux.HandleFunc("GET /positions/{id}", positionHandler.GetPosition)

	// 申请 API：提交公开（Lite 表单），成功后回显查询凭证；
	// 带 ?token= 的详情读是报名者本人查询（不需要管理员），无 token 仍是管理员接口
	mux.HandleFunc("POST /applications", applicationHandler.CreateApplication)
	mux.HandleFunc("GET /applications", requireAdmin(opts.Auth, applicationHandler.ListApplications))
	mux.HandleFunc("GET /applications/{id}", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Has("token") {
			applicationHandler.GetApplicationByQueryToken(w, r)
			return
		}
		requireAdmin(opts.Auth, applicationHandler.GetApplication)(w, r)
	})
	mux.HandleFunc("PUT /applications/{id}", requireAdmin(opts.Auth, applicationHandler.UpdateApplication))
	mux.HandleFunc("DELETE /applications/{id}", requireAdmin(opts.Auth, applicationHandler.DeleteApplication))

	// 候选人档案 API（内部）：读写均经 qtcloud-auth 核对 role=admin
	mux.HandleFunc("GET /candidates", requireAdmin(opts.Auth, candidateHandler.ListCandidates))
	mux.HandleFunc("POST /candidates", requireAdmin(opts.Auth, candidateHandler.CreateCandidate))
	mux.HandleFunc("GET /candidates/{id}", requireAdmin(opts.Auth, candidateHandler.GetCandidate))
	mux.HandleFunc("PUT /candidates/{id}", requireAdmin(opts.Auth, candidateHandler.UpdateCandidate))
	mux.HandleFunc("DELETE /candidates/{id}", requireAdmin(opts.Auth, candidateHandler.DeleteCandidate))

	return corsMiddleware(opts.CORSOrigins, mux)
}

// requireAdmin 是内部端点的闸：凭据经 qtcloud-auth /userinfo 核对，role=admin 才放行。
// 身份判定不本地化：身份云故障按 502 报，不自行放行。
func requireAdmin(auth *identity.Client, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if auth == nil {
			WriteError(w, "UNAUTHORIZED", "authorization required", http.StatusUnauthorized)
			return
		}
		user, err := auth.UserInfo(r.Context(), r.Header.Get("Authorization"))
		if err != nil {
			identity.WriteHTTPError(w, err)
			return
		}
		if user.Role != "admin" {
			WriteError(w, "FORBIDDEN", "admin required", http.StatusForbidden)
			return
		}
		next(w, r)
	}
}

func corsMiddleware(origins []string, next http.Handler) http.Handler {
	allowed := make(map[string]struct{}, len(origins))
	for _, origin := range origins {
		if o := strings.TrimSpace(origin); o != "" {
			allowed[o] = struct{}{}
		}
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" {
			if _, ok := allowed[origin]; ok {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Add("Vary", "Origin")
				w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			}
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
