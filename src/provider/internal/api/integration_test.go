package api

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/quanttide/qtrecurit-provider/internal/store"
	"github.com/quanttide/quanttide-auth-toolkit/packages/go/pkg/identity"
)

func newTestServerWithOptions(t *testing.T, opts Options, files map[string]string) *httptest.Server {
	t.Helper()
	dir := t.TempDir()
	for name, content := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0644); err != nil {
			t.Fatalf("write %s: %v", name, err)
		}
	}
	st, err := store.New(store.Config{Driver: "file", Path: dir})
	if err != nil {
		t.Fatalf("create store: %v", err)
	}
	t.Cleanup(func() { st.Close() })

	srv := httptest.NewServer(NewRouter(st, opts))
	t.Cleanup(srv.Close)
	return srv
}

// newFakeAuth 起一个假身份云：admin-token 是管理员，user-token 是普通账号，其余 401。
func newFakeAuth(t *testing.T) *identity.Client {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/userinfo" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		switch r.Header.Get("Authorization") {
		case "Bearer admin-token":
			_, _ = w.Write([]byte(`{"sub":"admin-1","username":"admin","role":"admin"}`))
		case "Bearer user-token":
			_, _ = w.Write([]byte(`{"sub":"user-1","username":"user","role":""}`))
		default:
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"error":"invalid_token"}`))
		}
	}))
	t.Cleanup(srv.Close)
	return identity.New(srv.URL)
}

func newTestServer(t *testing.T) *httptest.Server {
	t.Helper()
	return newTestServerWithOptions(t, Options{Auth: newFakeAuth(t)}, nil)
}

func doJSON(t *testing.T, method, url, body string) (*http.Response, map[string]any) {
	t.Helper()
	return doJSONHeader(t, method, url, "", "", body)
}

func doJSONHeader(t *testing.T, method, url, header, value, body string) (*http.Response, map[string]any) {
	t.Helper()
	req, err := http.NewRequest(method, url, strings.NewReader(body))
	if err != nil {
		t.Fatalf("new request: %v", err)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if header != "" {
		req.Header.Set(header, value)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("do request: %v", err)
	}
	t.Cleanup(func() { resp.Body.Close() })

	var v map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&v); err != nil {
		// 空数组或空 body：返回 nil，调用方自行处理
		v = nil
	}
	return resp, v
}

func doJSONAuth(t *testing.T, method, url, token, body string) (*http.Response, map[string]any) {
	t.Helper()
	return doJSONHeader(t, method, url, "Authorization", "Bearer "+token, body)
}

func doJSONAdmin(t *testing.T, method, url, body string) (*http.Response, map[string]any) {
	t.Helper()
	return doJSONAuth(t, method, url, "admin-token", body)
}

func TestHealth(t *testing.T) {
	srv := newTestServer(t)
	resp, v := doJSON(t, "GET", srv.URL+"/healthz", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status: got %d, want 200", resp.StatusCode)
	}
	if v["status"] != "ok" {
		t.Errorf("status field: got %v, want ok", v["status"])
	}
}

// --- 考评准则只读 API ---

func TestCriteria_EmptyLists(t *testing.T) {
	srv := newTestServer(t)
	for _, path := range []string{
		"/policies",
		"/criteria",
		"/assessments",
	} {
		resp, err := http.Get(srv.URL + path)
		if err != nil {
			t.Fatalf("get %s: %v", path, err)
		}
		body, _ := io.ReadAll(resp.Body)
		resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Errorf("%s: status %d, want 200", path, resp.StatusCode)
		}
		if strings.TrimSpace(string(body)) != "[]" {
			t.Errorf("%s: expected empty JSON array, got %s", path, body)
		}
	}
}

func TestCriteria_NotFound(t *testing.T) {
	srv := newTestServer(t)
	resp, v := doJSON(t, "GET", srv.URL+"/policies/none", "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("status: got %d, want 404", resp.StatusCode)
	}
	if _, ok := v["error"]; !ok {
		t.Errorf("expected error body, got %v", v)
	}
}

func TestCriteria_WriteNotAllowed(t *testing.T) {
	srv := newTestServer(t)
	resp, _ := doJSON(t, "POST", srv.URL+"/policies", `{"title":"x"}`)
	if resp.StatusCode != http.StatusMethodNotAllowed {
		t.Errorf("status: got %d, want 405", resp.StatusCode)
	}
}

func TestAssessments_SectionContract(t *testing.T) {
	seed := `{"records":{
		"tiers":{"name":"tiers","title":"三级漏斗","blocks":[
			{"kind":"p","text":"上一级不过，淘汰到下一级。"},
			{"kind":"tiers","tiers":[{"name":"标准模式","owner":"量潮科技","description":"完成客户付费任务"}]}
		]},
		"resume":{"name":"resume","title":"简历要求","blocks":[
			{"kind":"list","ordered":false,"items":[{"name":"邮箱","detail":"使用与本人对应的字母邮箱"}]}
		]}
	}}`
	srv := newTestServerWithOptions(t, Options{}, map[string]string{"assessments.json": seed})

	resp, err := http.Get(srv.URL + "/assessments")
	if err != nil {
		t.Fatalf("get assessments: %v", err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status: got %d, want 200", resp.StatusCode)
	}
	var sections []map[string]any
	if err := json.Unmarshal(body, &sections); err != nil {
		t.Fatalf("parse assessments: %v (%s)", err, body)
	}
	if len(sections) != 2 {
		t.Fatalf("got %d sections, want 2", len(sections))
	}
	for _, section := range sections {
		if section["name"] != "tiers" && section["name"] != "resume" {
			t.Errorf("unexpected section: %v", section["name"])
		}
		if _, ok := section["blocks"].([]any); !ok {
			t.Errorf("section %v blocks is not an array", section["name"])
		}
	}

	resp, v := doJSON(t, "GET", srv.URL+"/assessments/tiers", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get section status: got %d, want 200", resp.StatusCode)
	}
	if v["title"] != "三级漏斗" {
		t.Errorf("title = %v, want 三级漏斗", v["title"])
	}
	blocks, _ := v["blocks"].([]any)
	if len(blocks) != 2 || blocks[1].(map[string]any)["kind"] != "tiers" {
		t.Errorf("blocks mismatch: %v", blocks)
	}

	resp, v = doJSON(t, "GET", srv.URL+"/assessments/resume", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get resume status: got %d, want 200", resp.StatusCode)
	}
	blocks, _ = v["blocks"].([]any)
	if len(blocks) != 1 {
		t.Fatalf("resume blocks: got %d, want 1", len(blocks))
	}
	list := blocks[0].(map[string]any)
	if ordered, ok := list["ordered"]; !ok || ordered != false {
		t.Errorf("ordered:false must survive round-trip, got %v (present=%v)", ordered, ok)
	}
}

// --- 候选人档案 API ---

func TestCandidate_CreateAndQuery(t *testing.T) {
	srv := newTestServer(t)

	// 内部写入：评估记录 + 信任记录（同构契约）
	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{
		"name": "张三",
		"level": "实训生",
		"track": "T0-A",
		"records": [
			{"type": "问卷分析", "title": "责任心问卷", "description": "结构化问卷分析结果", "date": "2026-08-01", "source": "CLI 采集", "status": "done"},
			{"type": "历史行为", "title": "实训项目交付", "description": "按时交付任务", "date": "2026-08-05", "source": "考核沉淀", "status": "done"}
		]
	}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201, body %v", resp.StatusCode, v)
	}
	id, _ := v["id"].(string)
	token, _ := v["query_token"].(string)
	if id == "" {
		t.Fatal("expected non-empty id")
	}
	if token == "" {
		t.Fatal("expected auto-issued query_token")
	}
	if v["created_at"] == nil || v["updated_at"] == nil {
		t.Error("expected created_at/updated_at timestamps")
	}
	if v["query_token_issued_at"] == nil || v["query_token_expires_at"] == nil {
		t.Error("expected query token issued/expires timestamps")
	}

	// 候选人凭查询凭证查看自己的档案
	resp, v = doJSONAuth(t, "GET", srv.URL+"/candidates/"+id, token, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("query status: got %d, want 200", resp.StatusCode)
	}
	if v["id"] != id || v["name"] != "张三" {
		t.Errorf("query result mismatch: %v", v)
	}
	if _, ok := v["query_token"]; ok {
		t.Errorf("self-query response must not echo query_token: %v", v)
	}

	// 错误凭证 → 401
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates/"+id, "wrong-token", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("wrong token status: got %d, want 401", resp.StatusCode)
	}

	// 无凭证 → 401
	resp, _ = doJSON(t, "GET", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("no token status: got %d, want 401", resp.StatusCode)
	}
}

func TestCandidate_Me(t *testing.T) {
	srv := newTestServer(t)

	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"王五","records":[{"type":"评估","title":"分层","description":"实训生"}]}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201", resp.StatusCode)
	}
	token, _ := v["query_token"].(string)

	resp, v = doJSONAuth(t, "GET", srv.URL+"/me", token, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("me status: got %d, want 200, body %v", resp.StatusCode, v)
	}
	if v["name"] != "王五" {
		t.Errorf("me name = %v, want 王五", v["name"])
	}
	if _, ok := v["query_token"]; ok {
		t.Errorf("/me response must not echo query_token: %v", v)
	}

	// 错误凭证 / 缺失凭证 → 401
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/me", "wrong-token", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("wrong token status: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSON(t, "GET", srv.URL+"/me", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("missing token status: got %d, want 401", resp.StatusCode)
	}
}

func TestCandidate_QueryTokenLifecycle(t *testing.T) {
	srv := newTestServer(t)

	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"赵六"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201", resp.StatusCode)
	}
	id, _ := v["id"].(string)
	oldToken, _ := v["query_token"].(string)

	// 重新签发：旧凭证立即失效，新凭证可用
	resp, v = doJSONAdmin(t, "POST", srv.URL+"/candidates/"+id+"/query-token", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("rotate status: got %d, want 200, body %v", resp.StatusCode, v)
	}
	newToken, _ := v["query_token"].(string)
	if newToken == "" || newToken == oldToken {
		t.Fatalf("rotate must issue a new token, got %q", newToken)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/me", oldToken, "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("old token after rotate: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/me", newToken, "")
	if resp.StatusCode != http.StatusOK {
		t.Errorf("new token after rotate: got %d, want 200", resp.StatusCode)
	}

	// 撤销：凭证立即失效
	resp, _ = doJSONAdmin(t, "DELETE", srv.URL+"/candidates/"+id+"/query-token", "")
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("revoke status: got %d, want 204", resp.StatusCode)
	}
	resp, v = doJSONAuth(t, "GET", srv.URL+"/me", newToken, "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("revoked token: got %d, want 401", resp.StatusCode)
	}
	if detail, _ := v["error"].(map[string]any); detail["code"] != "QUERY_TOKEN_REVOKED" {
		t.Errorf("revoked code = %v, want QUERY_TOKEN_REVOKED", detail["code"])
	}

	// 撤销后可重新签发
	resp, v = doJSONAdmin(t, "POST", srv.URL+"/candidates/"+id+"/query-token", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("rotate after revoke status: got %d, want 200", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/me", v["query_token"].(string), "")
	if resp.StatusCode != http.StatusOK {
		t.Errorf("token after reissue: got %d, want 200", resp.StatusCode)
	}
}

func TestCandidate_QueryTokenExpired(t *testing.T) {
	seed := `{"records":{"c1":{"id":"c1","name":"过期","query_token":"expired-token","query_token_issued_at":"2026-01-01T00:00:00Z","query_token_expires_at":"2026-01-02T00:00:00Z","created_at":"2026-01-01T00:00:00Z","updated_at":"2026-01-01T00:00:00Z"}}}`
	srv := newTestServerWithOptions(t, Options{Auth: newFakeAuth(t)}, map[string]string{"candidates.json": seed})

	resp, v := doJSONAuth(t, "GET", srv.URL+"/me", "expired-token", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expired token status: got %d, want 401", resp.StatusCode)
	}
	if detail, _ := v["error"].(map[string]any); detail["code"] != "QUERY_TOKEN_EXPIRED" {
		t.Errorf("expired code = %v, want QUERY_TOKEN_EXPIRED", detail["code"])
	}
}

func TestCandidate_UpdatePreservesQueryToken(t *testing.T) {
	srv := newTestServer(t)

	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"钱七"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201", resp.StatusCode)
	}
	id, _ := v["id"].(string)
	token, _ := v["query_token"].(string)

	// 普通更新不覆盖查询凭证生命周期
	resp, _ = doJSONAdmin(t, "PUT", srv.URL+"/candidates/"+id, `{"name":"钱七","level":"实习生"}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("update status: got %d, want 200", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/me", token, "")
	if resp.StatusCode != http.StatusOK {
		t.Errorf("token after update: got %d, want 200", resp.StatusCode)
	}
}

func TestCandidate_GetCandidateBinding(t *testing.T) {
	srv := newTestServer(t)

	resp, a := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"甲"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create A status: got %d, want 201", resp.StatusCode)
	}
	resp, b := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"乙"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create B status: got %d, want 201", resp.StatusCode)
	}

	// 甲的凭证不能查乙的档案
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates/"+b["id"].(string), a["query_token"].(string), "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("cross-candidate token: got %d, want 401", resp.StatusCode)
	}
}

func TestCandidate_Validation(t *testing.T) {
	srv := newTestServer(t)
	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"level":"实训生"}`)
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("status: got %d, want 400", resp.StatusCode)
	}
	detail := v["error"].(map[string]any)
	if detail["code"] != "VALIDATION_ERROR" {
		t.Errorf("code: got %v, want VALIDATION_ERROR", detail["code"])
	}
}

func TestCandidate_UpdateDelete(t *testing.T) {
	srv := newTestServer(t)

	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"李四"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: %d", resp.StatusCode)
	}
	id, _ := v["id"].(string)

	// 更新：追加信任记录（推荐信）
	resp, v = doJSONAdmin(t, "PUT", srv.URL+"/candidates/"+id, `{
		"id": "`+id+`",
		"name": "李四",
		"query_token": "`+v["query_token"].(string)+`",
		"records": [{"type": "推荐信", "title": "创始人评价", "source": "背调报告", "status": "done"}]
	}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("update status: %d", resp.StatusCode)
	}
	records, _ := v["records"].([]any)
	if len(records) != 1 || records[0].(map[string]any)["type"] != "推荐信" {
		t.Errorf("records mismatch after update: %v", v["records"])
	}

	// 删除
	resp, _ = doJSONAdmin(t, "DELETE", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusNoContent {
		t.Errorf("delete status: %d, want 204", resp.StatusCode)
	}
	// 已删除：带凭证也查不到
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates/"+id, v["query_token"].(string), "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("get after delete status: got %d, want 404", resp.StatusCode)
	}
}

func TestCandidate_GetNotFound(t *testing.T) {
	srv := newTestServer(t)
	resp, _ := doJSON(t, "GET", srv.URL+"/candidates/none", "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("status: got %d, want 404", resp.StatusCode)
	}
}

// --- 内部写入端点鉴权 / CORS ---

func TestAdminAuth(t *testing.T) {
	srv := newTestServerWithOptions(t, Options{Auth: newFakeAuth(t)}, nil)

	// 内部端点缺凭证 / 错凭证 → 401
	resp, _ := doJSON(t, "POST", srv.URL+"/candidates", `{"name":"张三"}`)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("create without token: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "POST", srv.URL+"/candidates", "wrong", `{"name":"张三"}`)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("create with wrong token: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates", "wrong", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("list with wrong token: got %d, want 401", resp.StatusCode)
	}

	// 非管理员账号 → 403
	resp, _ = doJSONAuth(t, "POST", srv.URL+"/candidates", "user-token", `{"name":"张三"}`)
	if resp.StatusCode != http.StatusForbidden {
		t.Errorf("create as non-admin: got %d, want 403", resp.StatusCode)
	}

	// 管理员账号 → 201
	resp, _ = doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"张三"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Errorf("create as admin: got %d, want 201", resp.StatusCode)
	}

	// 公开只读端点不需要身份云凭证
	resp, _ = doJSON(t, "GET", srv.URL+"/assessments", "")
	if resp.StatusCode != http.StatusOK {
		t.Errorf("public assessments: got %d, want 200", resp.StatusCode)
	}
}

func TestAdminAuth_UpstreamUnavailable(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	t.Cleanup(upstream.Close)
	srv := newTestServerWithOptions(t, Options{Auth: identity.New(upstream.URL)}, nil)

	resp, _ := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"张三"}`)
	if resp.StatusCode != http.StatusBadGateway {
		t.Errorf("auth upstream down: got %d, want 502", resp.StatusCode)
	}
}

func TestCORS(t *testing.T) {
	origin := "https://lite.recurit.quanttide.com"
	srv := newTestServerWithOptions(t, Options{CORSOrigins: []string{origin}}, nil)

	req, _ := http.NewRequest("GET", srv.URL+"/assessments", nil)
	req.Header.Set("Origin", origin)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("get assessments: %v", err)
	}
	resp.Body.Close()
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != origin {
		t.Errorf("allow origin = %q, want %q", got, origin)
	}

	// 预检
	req, _ = http.NewRequest("OPTIONS", srv.URL+"/assessments", nil)
	req.Header.Set("Origin", origin)
	req.Header.Set("Access-Control-Request-Method", "GET")
	resp, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("preflight: %v", err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusNoContent {
		t.Errorf("preflight status = %d, want 204", resp.StatusCode)
	}
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != origin {
		t.Errorf("preflight allow origin = %q, want %q", got, origin)
	}
	if !strings.Contains(resp.Header.Get("Access-Control-Allow-Headers"), "Authorization") {
		t.Errorf("preflight allow headers missing Authorization: %q", resp.Header.Get("Access-Control-Allow-Headers"))
	}

	// 非白名单来源不下发允许头
	req, _ = http.NewRequest("GET", srv.URL+"/assessments", nil)
	req.Header.Set("Origin", "https://evil.example.com")
	resp, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("get with disallowed origin: %v", err)
	}
	resp.Body.Close()
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != "" {
		t.Errorf("disallowed origin should not get ACAO, got %q", got)
	}
}
