package store

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func newFileStore(t *testing.T) (Store, string) {
	t.Helper()
	dir := t.TempDir()
	s, err := New(Config{Driver: "file", Path: dir})
	if err != nil {
		t.Fatalf("New() error = %v", err)
	}
	t.Cleanup(func() { _ = s.Close() })
	return s, dir
}

func TestCreateGetListUpdateDelete(t *testing.T) {
	s, dir := newFileStore(t)

	id, err := s.Create("policies", []byte(`{"name":"返费上限"}`))
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if id == "" {
		t.Fatal("expected non-empty id")
	}

	got, err := s.Get("policies", id)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if !strings.Contains(string(got), "返费上限") {
		t.Errorf("读回内容不含写入值：%s", got)
	}

	// 写后读得回：新建一个 Store 实例，模拟另一个实例/另一次启动
	s2, err := New(Config{Driver: "file", Path: dir})
	if err != nil {
		t.Fatalf("New second store: %v", err)
	}
	defer func() { _ = s2.Close() }()

	list, err := s2.List("policies")
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	var items []map[string]any
	if err := json.Unmarshal(list, &items); err != nil {
		t.Fatalf("解析 List: %v", err)
	}
	if len(items) != 1 {
		t.Fatalf("List 条数 = %d，期望 1", len(items))
	}

	if err := s.Update("policies", id, []byte(`{"name":"返费上限（2026）"}`)); err != nil {
		t.Fatalf("Update: %v", err)
	}
	if err := s.Delete("policies", id); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	empty, err := s.List("policies")
	if err != nil {
		t.Fatalf("List after delete: %v", err)
	}
	if string(empty) != "[]" {
		t.Errorf("删除后应为空数组，实际 %s", empty)
	}
}

func TestMissingRecord(t *testing.T) {
	s, _ := newFileStore(t)

	if _, err := s.Get("criteria", "missing"); err == nil {
		t.Error("expected error getting missing record")
	}
	if err := s.Update("criteria", "missing", []byte(`{}`)); err == nil {
		t.Error("expected error updating missing record")
	}
	if err := s.Delete("criteria", "missing"); err == nil {
		t.Error("expected error deleting missing record")
	}
}

func TestEmptyCollection(t *testing.T) {
	s, _ := newFileStore(t)

	out, err := s.List("criteria")
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if string(out) != "[]" {
		t.Errorf("空集合应为 []，实际 %s", out)
	}
}

// TestSnapshotObjectShape 守卫集合的快照落盘格式：一个集合一个对象，
// 内容是 {"records":{"<id>": {...}}}——与线上存量数据对象同形。
func TestSnapshotObjectShape(t *testing.T) {
	s, dir := newFileStore(t)

	id, err := s.Create("test_collection", []byte(`{"name":"a"}`))
	if err != nil {
		t.Fatalf("Create: %v", err)
	}

	raw, err := os.ReadFile(filepath.Join(dir, "test_collection.json"))
	if err != nil {
		t.Fatalf("read snapshot: %v", err)
	}
	var wrapper struct {
		Records map[string]json.RawMessage `json:"records"`
	}
	if err := json.Unmarshal(raw, &wrapper); err != nil {
		t.Fatalf("parse snapshot: %v", err)
	}
	if _, ok := wrapper.Records[id]; !ok {
		t.Fatalf("snapshot records 缺 %s：%v", id, wrapper.Records)
	}
}

func TestObjectKey(t *testing.T) {
	cases := []struct {
		key, collection, want string
	}{
		{"", "positions", "positions.json"},
		{"qtrecurit", "positions", "qtrecurit/positions.json"},
		{"qtrecurit", "positions.json", "qtrecurit/positions.json"},
		{"/qtrecurit/", "applications", "qtrecurit/applications.json"},
	}
	for _, tc := range cases {
		s := &snapshotStore{key: strings.Trim(tc.key, "/")}
		if got := s.objectKey(tc.collection); got != tc.want {
			t.Errorf("objectKey(%q, %q) = %q, want %q", tc.key, tc.collection, got, tc.want)
		}
	}
}

func TestUnknownDriver(t *testing.T) {
	if _, err := New(Config{Driver: "postgres"}); err == nil {
		t.Error("expected error for unknown driver")
	}
}

// oss 驱动缺桶名或缺凭证当场报错，不静默降级到 file。
func TestOSSDriverMissingConfig(t *testing.T) {
	if _, err := New(Config{Driver: "oss"}); err == nil {
		t.Error("expected error for oss without bucket")
	}
	if _, err := New(Config{Driver: "s3", Path: "bucket"}); err == nil {
		t.Error("expected error for s3 alias without credentials")
	}
}
