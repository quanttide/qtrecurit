package api

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// rawRequest 返回状态码与原始响应体，便于比对「同形同体」的 404。
func rawRequest(t *testing.T, method, url string) (int, []byte) {
	t.Helper()
	req, err := http.NewRequest(method, url, nil)
	if err != nil {
		t.Fatalf("new request: %v", err)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("do request: %v", err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	return resp.StatusCode, body
}

// rawRequestAuth 带 Authorization 头读原始响应体。
func rawRequestAuth(t *testing.T, method, url, token string) (int, []byte) {
	t.Helper()
	req, err := http.NewRequest(method, url, nil)
	if err != nil {
		t.Fatalf("new request: %v", err)
	}
	req.Header.Set("Authorization", "Bearer "+token)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("do request: %v", err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	return resp.StatusCode, body
}

// submitApplication 提交一条申请，返回服务端生成的申请正文与查询凭证。
func submitApplication(t *testing.T, srv *httptest.Server, name, email string) (map[string]any, string) {
	t.Helper()
	body := fmt.Sprintf(`{
		"mode": "生产实习期末考",
		"name": %q,
		"email": %q,
		"work_plan": {"directions": ["量潮数据"], "task": "做一个数据看板"}
	}`, name, email)
	resp, v := doJSON(t, "POST", srv.URL+"/applications", body)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201, body %v", resp.StatusCode, v)
	}
	token, _ := v["queryToken"].(string)
	if token == "" {
		t.Fatalf("queryToken missing: %v", v)
	}
	app, ok := v["application"].(map[string]any)
	if !ok || app["id"] == nil {
		t.Fatalf("application missing in create response: %v", v)
	}
	return app, token
}

// TestApplicationQueryToken_CreateAndSelfRead 提交得凭证 → 本人凭 token 可读，
// 响应形状与管理员读单条一致；凭证长度足够且各条不同（不可猜、只绑一条）。
func TestApplicationQueryToken_CreateAndSelfRead(t *testing.T) {
	srv := newTestServer(t)

	app, token := submitApplication(t, srv, "张三", "zhangsan@example.com")
	app2, token2 := submitApplication(t, srv, "李四", "lisi@example.com")
	id := app["id"].(string)
	id2 := app2["id"].(string)

	if len(token) < 22 {
		t.Fatalf("queryToken too short (%d chars), want >= 22 (16+ bytes entropy)", len(token))
	}
	if token == token2 {
		t.Fatal("tokens must differ per application")
	}
	if id == id2 {
		t.Fatal("ids must differ per application")
	}

	resp, self := doJSON(t, "GET", srv.URL+"/applications/"+id+"?token="+token, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("self read status: got %d, want 200, body %v", resp.StatusCode, self)
	}
	if self["id"] != id || self["name"] != "张三" {
		t.Errorf("self read mismatch: %v", self)
	}

	// 与管理员读单条形状一致
	resp, admin := doJSONAdmin(t, "GET", srv.URL+"/applications/"+id, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("admin read status: got %d, want 200", resp.StatusCode)
	}
	adminJSON, _ := json.Marshal(admin)
	selfJSON, _ := json.Marshal(self)
	if string(adminJSON) != string(selfJSON) {
		t.Errorf("self read shape mismatch:\n self=%s\n admin=%s", selfJSON, adminJSON)
	}

	// 凭证只绑自己这条：拿第二条的 id 配第一条的 token 读不到
	code, body := rawRequest(t, "GET", srv.URL+"/applications/"+id2+"?token="+token)
	if code != http.StatusNotFound {
		t.Errorf("cross-application token: got %d, want 404, body %s", code, body)
	}
}

// TestApplicationQueryToken_Uniform404 错凭证、空凭证、缺凭证值、id 不存在
// 一律回同一个 404（状态码与响应体逐字节相同）。
func TestApplicationQueryToken_Uniform404(t *testing.T) {
	srv := newTestServer(t)

	app, token := submitApplication(t, srv, "张三", "zhangsan@example.com")
	id := app["id"].(string)

	wrongToken := token[:len(token)-1] + "x"
	// 确保 wrongToken 真的不同于 token
	if wrongToken == token {
		wrongToken = token + "a"
	}
	cases := []struct {
		name string
		url  string
	}{
		{"wrong token", srv.URL + "/applications/" + id + "?token=" + wrongToken},
		{"empty token", srv.URL + "/applications/" + id + "?token="},
		{"blank token", srv.URL + "/applications/" + id + "?token=%20"},
		{"missing id with valid token", srv.URL + "/applications/none?token=" + token},
		{"missing id with wrong token", srv.URL + "/applications/none?token=nonsense"},
		{"missing id with empty token", srv.URL + "/applications/none?token="},
	}
	var wantCode int
	var wantBody []byte
	for i, tc := range cases {
		code, body := rawRequest(t, "GET", tc.url)
		if code != http.StatusNotFound {
			t.Errorf("%s: status got %d, want 404 (body %s)", tc.name, code, body)
		}
		if i == 0 {
			wantCode, wantBody = code, body
			continue
		}
		if code != wantCode || string(body) != string(wantBody) {
			t.Errorf("%s: response differs: got %d %q, want %d %q",
				tc.name, code, body, wantCode, wantBody)
		}
	}
}

// TestApplicationQueryToken_NoTokenKeepsAdminAuth 无 ?token= 时管理员语义不动：
// 无凭证 401、非管理员 403、管理员 200、管理员读缺失 404。
func TestApplicationQueryToken_NoTokenKeepsAdminAuth(t *testing.T) {
	srv := newTestServer(t)
	app, _ := submitApplication(t, srv, "张三", "zhangsan@example.com")
	id := app["id"].(string)

	code, _ := rawRequest(t, "GET", srv.URL+"/applications/"+id)
	if code != http.StatusUnauthorized {
		t.Errorf("no auth: got %d, want 401", code)
	}
	code, _ = rawRequestAuth(t, "GET", srv.URL+"/applications/"+id, "user-token")
	if code != http.StatusForbidden {
		t.Errorf("non-admin: got %d, want 403", code)
	}
	code, _ = rawRequestAuth(t, "GET", srv.URL+"/applications/"+id, "admin-token")
	if code != http.StatusOK {
		t.Errorf("admin: got %d, want 200", code)
	}
	code, _ = rawRequestAuth(t, "GET", srv.URL+"/applications/none", "admin-token")
	if code != http.StatusNotFound {
		t.Errorf("admin missing: got %d, want 404", code)
	}

	// 列表接口不因本次改动放松
	code, _ = rawRequest(t, "GET", srv.URL+"/applications")
	if code != http.StatusUnauthorized {
		t.Errorf("list without auth: got %d, want 401", code)
	}
	code, _ = rawRequestAuth(t, "GET", srv.URL+"/applications", "user-token")
	if code != http.StatusForbidden {
		t.Errorf("list as non-admin: got %d, want 403", code)
	}
}

// TestApplicationQueryToken_AdjacentIDsUnreadable 遍历相邻 id 与变体 id
// （含相邻数字、截断、改末尾字符）都不能凭 token 读到别人的申请。
func TestApplicationQueryToken_AdjacentIDsUnreadable(t *testing.T) {
	srv := newTestServer(t)
	app, token := submitApplication(t, srv, "张三", "zhangsan@example.com")
	id := app["id"].(string)

	candidates := []string{}
	// 顺序 id 猜测
	for i := 0; i < 30; i++ {
		candidates = append(candidates, fmt.Sprintf("%d", i))
	}
	// 以真实 id 为基准的变体：截断、改末位、追加
	candidates = append(candidates,
		id[:len(id)-1],
		id[:len(id)-2],
		id+"0",
		id+"1",
	)
	last := id[len(id)-1]
	replacement := "0"
	if last == '0' {
		replacement = "1"
	}
	candidates = append(candidates, id[:len(id)-1]+replacement)

	for _, candidate := range candidates {
		if candidate == id || candidate == "" {
			continue
		}
		url := srv.URL + "/applications/" + candidate + "?token=" + token
		code, body := rawRequest(t, "GET", url)
		if code != http.StatusNotFound {
			t.Errorf("adjacent id %q readable? status=%d body=%s", candidate, code, strings.TrimSpace(string(body)))
		}
	}
}
