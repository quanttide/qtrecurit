package api

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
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

func doListAdmin(t *testing.T, url string) []map[string]any {
	t.Helper()
	req, err := http.NewRequest(http.MethodGet, url, nil)
	if err != nil {
		t.Fatalf("new request: %v", err)
	}
	req.Header.Set("Authorization", "Bearer admin-token")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("do request: %v", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status: got %d, want 200", resp.StatusCode)
	}
	var list []map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&list); err != nil {
		t.Fatalf("decode: %v", err)
	}
	return list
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
	if s, _ := v["version"].(string); s == "" {
		t.Errorf("version must be reported, got %v", v["version"])
	}
}

// --- 考评准则只读 API ---

func TestCriteria_EmptyLists(t *testing.T) {
	srv := newTestServer(t)
	for _, path := range []string{
		"/policies",
		"/criteria",
		"/positions",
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

// TestPositions_Contract 验证岗位契约：证据要求与考核映射的字段形状——
// gate:true 与 record_types 保留，空 evidence 保持 []（不是 null），空 assessment 映射不输出字段。
func TestPositions_Contract(t *testing.T) {
	fixture := `{"records":{
		"data-engineer":{"id":"data-engineer","name":"数据工程师","employer":"qtacademy","employment":"实习","category":"技术类","duty":"负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。","assessment":{},"evidence":[
			{"id":"paid-task","title":"客户付费任务","record_types":["考核沉淀"],"gate":true},
			{"id":"client-review","title":"客户好评","record_types":["历史行为"]}
		]},
		"architect":{"id":"architect","name":"架构师","employer":"qttech","assessment":{},"evidence":[]}
	}}`
	srv := newTestServerWithOptions(t, Options{}, map[string]string{"positions.json": fixture})

	resp, err := http.Get(srv.URL + "/positions")
	if err != nil {
		t.Fatalf("get positions: %v", err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status: got %d, want 200", resp.StatusCode)
	}
	var positions []map[string]any
	if err := json.Unmarshal(body, &positions); err != nil {
		t.Fatalf("parse positions: %v (%s)", err, body)
	}
	if len(positions) != 2 {
		t.Fatalf("got %d positions, want 2", len(positions))
	}

	resp, v := doJSON(t, "GET", srv.URL+"/positions/data-engineer", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get position status: got %d, want 200", resp.StatusCode)
	}
	if v["employer"] != "qtacademy" {
		t.Errorf("employer = %v, want qtacademy", v["employer"])
	}
	if v["duty"] != "负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。" {
		t.Errorf("duty = %v, want site 岗位正本职责", v["duty"])
	}
	evidence, _ := v["evidence"].([]any)
	if len(evidence) != 2 {
		t.Fatalf("evidence: got %d, want 2", len(evidence))
	}
	gate := evidence[0].(map[string]any)
	if gate["gate"] != true {
		t.Errorf("gate:true must survive round-trip, got %v", gate["gate"])
	}
	types, _ := gate["record_types"].([]any)
	if len(types) != 1 || types[0] != "考核沉淀" {
		t.Errorf("record_types mismatch: %v", types)
	}

	// 待明确项的形状：空 evidence 保持 []，空 assessment 保持 {}
	resp, v = doJSON(t, "GET", srv.URL+"/positions/architect", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get architect status: got %d, want 200", resp.StatusCode)
	}
	evidence, ok := v["evidence"].([]any)
	if !ok || len(evidence) != 0 {
		t.Errorf("empty evidence must stay [], got %v", v["evidence"])
	}
	assessment, ok := v["assessment"].(map[string]any)
	if !ok || len(assessment) != 0 {
		t.Errorf("empty assessment must stay {}, got %v", v["assessment"])
	}
}

// --- 申请 API ---

func TestApplications_EmptyList(t *testing.T) {
	srv := newTestServer(t)
	if list := doListAdmin(t, srv.URL+"/applications"); len(list) != 0 {
		t.Errorf("empty list must be [], got %v", list)
	}
}

func TestApplications_CreateStandardPublic(t *testing.T) {
	srv := newTestServer(t)

	// 公开提交：无 Authorization，客户端伪造的服务端字段应被忽略
	resp, v := doJSON(t, "POST", srv.URL+"/applications", `{
		"id": "fake-id",
		"status": "accepted",
		"review_note": "fake note",
		"created_at": "2000-01-01T00:00:00Z",
		"mode": "生产实习期末考",
		"name": "张三",
		"email": "zhangsan@example.com",
		"school": "浙江理工大学",
		"internship_type": "实习",
		"job_type": "技术类",
		"job_title": "数据工程师",
		"work_plan": {
			"directions": ["量潮数据"],
			"task": "为一家中小电商完成销售数据看板",
			"approach": "两周内访谈需求并交付看板",
			"support": "不需要，独立完成",
			"split": ""
		}
	}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201, body %v", resp.StatusCode, v)
	}
	if tok, _ := v["queryToken"].(string); tok == "" {
		t.Fatalf("queryToken must be returned on create, body %v", v)
	}
	appBody, ok := v["application"].(map[string]any)
	if !ok {
		t.Fatalf("application must be nested object, body %v", v)
	}
	v = appBody
	id, _ := v["id"].(string)
	if id == "" || id == "fake-id" {
		t.Fatalf("id = %q, want server-generated id", id)
	}
	if v["status"] != "submitted" {
		t.Errorf("status = %v, want submitted", v["status"])
	}
	if _, ok := v["review_note"]; ok {
		t.Errorf("review_note must be empty on create, got %v", v["review_note"])
	}
	if v["created_at"] == "2000-01-01T00:00:00Z" || v["created_at"] == nil || v["updated_at"] == nil {
		t.Errorf("timestamps must be server-generated, got %v / %v", v["created_at"], v["updated_at"])
	}
	if v["name"] != "张三" || v["email"] != "zhangsan@example.com" || v["school"] != "浙江理工大学" {
		t.Errorf("basic fields mismatch: %v", v)
	}
	if v["job_title"] != "数据工程师" || v["internship_type"] != "实习" || v["job_type"] != "技术类" {
		t.Errorf("job fields mismatch: %v", v)
	}
	plan, ok := v["work_plan"].(map[string]any)
	if !ok {
		t.Fatalf("work_plan must be object, got %v", v["work_plan"])
	}
	dirs, _ := plan["directions"].([]any)
	if len(dirs) != 1 || dirs[0] != "量潮数据" {
		t.Errorf("directions mismatch: %v", plan["directions"])
	}
	if plan["task"] != "为一家中小电商完成销售数据看板" || plan["support"] != "不需要，独立完成" {
		t.Errorf("standard plan mismatch: %v", plan)
	}

	// 内部详情读取需要管理员
	resp, v = doJSONAdmin(t, "GET", srv.URL+"/applications/"+id, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get status: got %d, want 200", resp.StatusCode)
	}
	if v["id"] != id || v["name"] != "张三" {
		t.Errorf("detail mismatch: %v", v)
	}
}

func TestApplications_CreateByMode(t *testing.T) {
	srv := newTestServer(t)
	cases := []struct {
		name string
		body string
		want map[string]any
	}{
		{
			name: "生产实习期末考",
			body: `{
				"mode": "生产实习期末考",
				"name": "李四",
				"email": "lisi@example.com",
				"internship_type": "实习",
				"job_type": "市场类",
				"work_plan": {
					"directions": ["量潮课堂"],
					"task": "为量潮课堂班课做推广",
					"approach": "社群与内容平台",
					"support": "不需要，独立完成",
					"split": ""
				}
			}`,
			want: map[string]any{"task": "为量潮课堂班课做推广", "approach": "社群与内容平台"},
		},
		{
			name: "生产实习期末考带默认值",
			body: `{
				"mode": "生产实习期末考",
				"name": "王五",
				"email": "wangwu@example.com",
				"work_plan": {
					"task": "推广量潮课堂班课"
				}
			}`,
			want: map[string]any{"task": "推广量潮课堂班课"},
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			resp, v := doJSON(t, "POST", srv.URL+"/applications", tc.body)
			if resp.StatusCode != http.StatusCreated {
				t.Fatalf("create status: got %d, want 201, body %v", resp.StatusCode, v)
			}
			appBody, ok := v["application"].(map[string]any)
			if !ok {
				t.Fatalf("application must be nested object, body %v", v)
			}
			v = appBody
			if v["status"] != "submitted" {
				t.Errorf("status = %v, want submitted", v["status"])
			}
			if tc.name == "生产实习期末考带默认值" {
				if v["internship_type"] != "实习" || v["job_type"] != "技术类" {
					t.Errorf("defaults mismatch: %v / %v", v["internship_type"], v["job_type"])
				}
			}
			plan, _ := v["work_plan"].(map[string]any)
			if tc.name == "生产实习期末考" {
				dirs, _ := plan["directions"].([]any)
				if len(dirs) != 1 || dirs[0] != "量潮课堂" {
					t.Errorf("directions mismatch: %v", plan["directions"])
				}
			}
			for key, want := range tc.want {
				if plan[key] != want {
					t.Errorf("work_plan[%s] = %v, want %v", key, plan[key], want)
				}
			}
		})
	}
}

func TestApplications_Validation(t *testing.T) {
	srv := newTestServer(t)
	cases := []struct {
		name string
		body string
	}{
		{"missing mode", `{"name":"张三","email":"a@example.com","work_plan":{"task":"t"}}`},
		{"invalid mode", `{"mode":"新兵模式","name":"张三","email":"a@example.com","work_plan":{"task":"t"}}`},
		{"deprecated 标准模式", `{"mode":"标准模式","name":"张三","email":"a@example.com","work_plan":{"task":"t"}}`},
		{"missing name", `{"mode":"生产实习期末考","email":"a@example.com","work_plan":{"task":"t"}}`},
		{"missing email", `{"mode":"生产实习期末考","name":"张三","work_plan":{"task":"t"}}`},
		{"invalid email", `{"mode":"生产实习期末考","name":"张三","email":"not-an-email","work_plan":{"task":"t"}}`},
		{"invalid internship type", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","internship_type":"临时实习","work_plan":{"task":"t"}}`},
		{"deprecated 教学实习", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","internship_type":"教学实习","work_plan":{"task":"t"}}`},
		{"invalid job type", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","job_type":"神秘类","work_plan":{"task":"t"}}`},
		{"invalid direction", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","work_plan":{"directions":["火星"],"task":"t"}}`},
		{"missing task", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","work_plan":{"directions":["量潮数据"]}}`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			resp, v := doJSON(t, "POST", srv.URL+"/applications", tc.body)
			if resp.StatusCode != http.StatusBadRequest {
				t.Fatalf("status: got %d, want 400, body %v", resp.StatusCode, v)
			}
			detail, _ := v["error"].(map[string]any)
			if detail["code"] != "VALIDATION_ERROR" {
				t.Errorf("code = %v, want VALIDATION_ERROR", detail["code"])
			}
		})
	}

	// 旧值「标准模式」被拒，返回 400 invalid mode
	resp, v := doJSON(t, "POST", srv.URL+"/applications", `{"mode":"标准模式","name":"张三","email":"a@example.com","work_plan":{"task":"t"}}`)
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("deprecated mode status: got %d, want 400, body %v", resp.StatusCode, v)
	}
	if detail, _ := v["error"].(map[string]any); detail["message"] != "invalid mode" {
		t.Errorf("deprecated mode message = %v, want invalid mode", detail["message"])
	}

	resp, v = doJSON(t, "POST", srv.URL+"/applications", `{invalid`)
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("invalid json status: got %d, want 400", resp.StatusCode)
	}
	if detail, _ := v["error"].(map[string]any); detail["code"] != "INVALID_INPUT" {
		t.Errorf("invalid json code = %v, want INVALID_INPUT", detail["code"])
	}
}

func TestApplications_FilterAndGet(t *testing.T) {
	srv := newTestServer(t)

	create := func(body string) string {
		t.Helper()
		resp, v := doJSON(t, "POST", srv.URL+"/applications", body)
		if resp.StatusCode != http.StatusCreated {
			t.Fatalf("create: got %d, body %v", resp.StatusCode, v)
		}
		appBody, _ := v["application"].(map[string]any)
		return appBody["id"].(string)
	}
	id1 := create(`{"mode":"生产实习期末考","name":"张三","email":"zhangsan@example.com","work_plan":{"directions":["量潮数据"],"task":"t1"}}`)
	create(`{"mode":"生产实习期末考","name":"李四","email":"lisi@example.com","work_plan":{"task":"t2"}}`)
	create(`{"mode":"生产实习期末考","name":"王五","email":"wangwu@example.com","work_plan":{"task":"t3"}}`)

	// 无凭证 / 非管理员不可读内部列表
	resp, _ := doJSON(t, "GET", srv.URL+"/applications", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("list without auth: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/applications", "user-token", "")
	if resp.StatusCode != http.StatusForbidden {
		t.Errorf("list as non-admin: got %d, want 403", resp.StatusCode)
	}

	if all := doListAdmin(t, srv.URL+"/applications"); len(all) != 3 {
		t.Fatalf("got %d applications, want 3", len(all))
	}
	filtered := doListAdmin(t, srv.URL+"/applications?mode="+url.QueryEscape("生产实习期末考"))
	if len(filtered) != 3 {
		t.Errorf("mode filter mismatch: %v", filtered)
	}
	filtered = doListAdmin(t, srv.URL+"/applications?mode="+url.QueryEscape("众包模式"))
	if len(filtered) != 0 {
		t.Errorf("legacy mode filter: got %d, want 0", len(filtered))
	}
	// 用原始 UTF-8 查询串直接请求（路径按服务端解码）
	filtered = doListAdmin(t, srv.URL+"/applications?status=submitted")
	if len(filtered) != 3 {
		t.Errorf("status filter: got %d, want 3", len(filtered))
	}

	// 详情：无凭证 401，管理员 200，缺失 404
	resp, _ = doJSON(t, "GET", srv.URL+"/applications/"+id1, "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("detail without auth: got %d, want 401", resp.StatusCode)
	}
	resp, v := doJSONAdmin(t, "GET", srv.URL+"/applications/"+id1, "")
	if resp.StatusCode != http.StatusOK || v["id"] != id1 {
		t.Errorf("detail: status=%d body=%v", resp.StatusCode, v)
	}
	resp, _ = doJSONAdmin(t, "GET", srv.URL+"/applications/none", "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("detail missing: got %d, want 404", resp.StatusCode)
	}
}

func TestApplications_UpdateReviewAndDelete(t *testing.T) {
	srv := newTestServer(t)

	resp, v := doJSON(t, "POST", srv.URL+"/applications", `{"mode":"生产实习期末考","name":"王五","email":"wangwu@example.com","work_plan":{"task":"作品"}}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create status: got %d, want 201", resp.StatusCode)
	}
	appBody, _ := v["application"].(map[string]any)
	id := appBody["id"].(string)

	// 审核状态与备注可更新；申请正文不可改写
	resp, v = doJSONAdmin(t, "PUT", srv.URL+"/applications/"+id, `{"name":"改名","status":"reviewing","review_note":"安排面谈"}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("update status: got %d, want 200, body %v", resp.StatusCode, v)
	}
	if v["status"] != "reviewing" || v["review_note"] != "安排面谈" {
		t.Errorf("review fields mismatch: %v", v)
	}
	if v["name"] != "王五" {
		t.Errorf("immutable applicant field changed: %v", v["name"])
	}
	resp, v = doJSONAdmin(t, "PUT", srv.URL+"/applications/"+id, `{"status":"accepted"}`)
	if resp.StatusCode != http.StatusOK || v["status"] != "accepted" {
		t.Errorf("accept update: status=%d body=%v", resp.StatusCode, v)
	}
	if v["review_note"] != "安排面谈" {
		t.Errorf("review_note should be preserved when omitted, got %v", v["review_note"])
	}
	resp, v = doJSONAdmin(t, "PUT", srv.URL+"/applications/"+id, `{"status":"unknown"}`)
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("invalid status: got %d, want 400", resp.StatusCode)
	}
	if detail, _ := v["error"].(map[string]any); detail["code"] != "VALIDATION_ERROR" {
		t.Errorf("invalid status code = %v, want VALIDATION_ERROR", detail["code"])
	}

	// 非管理员不可改
	resp, _ = doJSONAuth(t, "PUT", srv.URL+"/applications/"+id, "user-token", `{"status":"rejected"}`)
	if resp.StatusCode != http.StatusForbidden {
		t.Errorf("update as non-admin: got %d, want 403", resp.StatusCode)
	}

	// 删除
	resp, _ = doJSONAdmin(t, "DELETE", srv.URL+"/applications/"+id, "")
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("delete status: got %d, want 204", resp.StatusCode)
	}
	resp, _ = doJSONAdmin(t, "GET", srv.URL+"/applications/"+id, "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("get after delete: got %d, want 404", resp.StatusCode)
	}
	resp, _ = doJSONAdmin(t, "DELETE", srv.URL+"/applications/"+id, "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("delete missing: got %d, want 404", resp.StatusCode)
	}
}

// --- 候选人档案 API（内部） ---

func TestCandidate_CreateAndGet(t *testing.T) {
	srv := newTestServer(t)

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
	if id == "" {
		t.Fatal("expected non-empty id")
	}
	if v["created_at"] == nil || v["updated_at"] == nil {
		t.Error("expected created_at/updated_at timestamps")
	}
	for _, key := range []string{"query_token", "query_token_issued_at", "query_token_expires_at", "query_token_revoked_at"} {
		if _, ok := v[key]; ok {
			t.Errorf("legacy query token field %s must not be returned: %v", key, v)
		}
	}

	// 内部详情读取经管理员鉴权
	resp, v = doJSONAdmin(t, "GET", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get status: got %d, want 200", resp.StatusCode)
	}
	if v["id"] != id || v["name"] != "张三" {
		t.Errorf("get result mismatch: %v", v)
	}
	resp, _ = doJSON(t, "GET", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("get without auth: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates/"+id, "user-token", "")
	if resp.StatusCode != http.StatusForbidden {
		t.Errorf("get as non-admin: got %d, want 403", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/candidates/"+id, "wrong-token", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("get with wrong token: got %d, want 401", resp.StatusCode)
	}
}

func TestCandidate_PositionField(t *testing.T) {
	srv := newTestServer(t)
	resp, v := doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"王五","position":"data-engineer"}`)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create: got %d, want 201", resp.StatusCode)
	}
	if v["position"] != "data-engineer" {
		t.Errorf("position = %v, want data-engineer", v["position"])
	}
	id := v["id"].(string)

	resp, v = doJSONAdmin(t, "GET", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusOK || v["position"] != "data-engineer" {
		t.Errorf("get position: status=%d position=%v", resp.StatusCode, v["position"])
	}

	// 整条替换：不带 position 即清空目标岗位
	resp, v = doJSONAdmin(t, "PUT", srv.URL+"/candidates/"+id, `{"name":"王五"}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("update: got %d, want 200", resp.StatusCode)
	}
	if _, ok := v["position"]; ok {
		t.Errorf("position must be cleared by full replace, got %v", v["position"])
	}
}

func TestCandidate_FilterByPosition(t *testing.T) {
	srv := newTestServer(t)
	doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"甲","position":"data-engineer"}`)
	doJSONAdmin(t, "POST", srv.URL+"/candidates", `{"name":"乙","position":"architect"}`)

	if all := doListAdmin(t, srv.URL+"/candidates"); len(all) != 2 {
		t.Fatalf("got %d candidates, want 2", len(all))
	}
	filtered := doListAdmin(t, srv.URL+"/candidates?position=data-engineer")
	if len(filtered) != 1 || filtered[0]["name"] != "甲" {
		t.Errorf("filter mismatch: %v", filtered)
	}
	// 过滤是查询不是匹配：无命中返回空数组，不是错误
	if none := doListAdmin(t, srv.URL+"/candidates?position=no-such"); len(none) != 0 {
		t.Errorf("empty filter must stay [], got %v", none)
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
	resp, _ = doJSONAdmin(t, "GET", srv.URL+"/candidates/"+id, "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("get after delete status: got %d, want 404", resp.StatusCode)
	}
}

func TestCandidate_GetNotFound(t *testing.T) {
	srv := newTestServer(t)
	resp, _ := doJSONAdmin(t, "GET", srv.URL+"/candidates/none", "")
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("status: got %d, want 404", resp.StatusCode)
	}
}

// --- 旧接口已删除 ---

func TestRemovedEndpoints(t *testing.T) {
	srv := newTestServer(t)
	requests := []struct {
		method string
		path   string
		admin  bool
	}{
		{"GET", "/assessments", false},
		{"GET", "/assessments/tiers", false},
		{"GET", "/me", false},
		{"PUT", "/me/position", false},
		{"POST", "/me/records", false},
		{"POST", "/candidates/c1/query-token", true},
		{"DELETE", "/candidates/c1/query-token", true},
	}
	for _, req := range requests {
		var resp *http.Response
		if req.admin {
			resp, _ = doJSONAdmin(t, req.method, srv.URL+req.path, `{}`)
		} else {
			resp, _ = doJSON(t, req.method, srv.URL+req.path, `{}`)
		}
		if resp.StatusCode != http.StatusNotFound {
			t.Errorf("%s %s: got %d, want 404", req.method, req.path, resp.StatusCode)
		}
	}
}

// --- 内部端点鉴权 / CORS ---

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

	// 公开端点：只读与申请提交都不需要凭证
	resp, _ = doJSON(t, "GET", srv.URL+"/positions", "")
	if resp.StatusCode != http.StatusOK {
		t.Errorf("public positions: got %d, want 200", resp.StatusCode)
	}
	resp, _ = doJSON(t, "POST", srv.URL+"/applications", `{"mode":"生产实习期末考","name":"张三","email":"a@example.com","work_plan":{"task":"t"}}`)
	if resp.StatusCode != http.StatusCreated {
		t.Errorf("public application submit: got %d, want 201", resp.StatusCode)
	}
	// 申请内部读取需要管理员
	resp, _ = doJSON(t, "GET", srv.URL+"/applications", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("applications list without token: got %d, want 401", resp.StatusCode)
	}
	resp, _ = doJSONAuth(t, "GET", srv.URL+"/applications", "user-token", "")
	if resp.StatusCode != http.StatusForbidden {
		t.Errorf("applications list as non-admin: got %d, want 403", resp.StatusCode)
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

	req, _ := http.NewRequest("GET", srv.URL+"/positions", nil)
	req.Header.Set("Origin", origin)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("get positions: %v", err)
	}
	resp.Body.Close()
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != origin {
		t.Errorf("allow origin = %q, want %q", got, origin)
	}

	// 预检
	req, _ = http.NewRequest("OPTIONS", srv.URL+"/applications", nil)
	req.Header.Set("Origin", origin)
	req.Header.Set("Access-Control-Request-Method", "POST")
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
	if !strings.Contains(resp.Header.Get("Access-Control-Allow-Methods"), "POST") {
		t.Errorf("preflight allow methods missing POST: %q", resp.Header.Get("Access-Control-Allow-Methods"))
	}

	// 非白名单来源不下发允许头
	req, _ = http.NewRequest("GET", srv.URL+"/positions", nil)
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
