package store

import (
	"encoding/json"
	"errors"
	"strings"
	"testing"
)

// fakeObjects 是 objectClient 的假实现：内存 map，可注入读失败。
type fakeObjects struct {
	data   map[string][]byte
	getErr error
	puts   int
}

func newFakeObjects() *fakeObjects { return &fakeObjects{data: map[string][]byte{}} }

func (f *fakeObjects) get(key string) ([]byte, bool, error) {
	if f.getErr != nil {
		return nil, false, f.getErr
	}
	v, ok := f.data[key]
	return v, ok, nil
}

func (f *fakeObjects) put(key string, data []byte) error {
	f.puts++
	f.data[key] = data
	return nil
}

func TestOSSStoreWriteThenRead(t *testing.T) {
	objects := newFakeObjects()
	s := &ossStore{objects: objects, key: "qtrecurit"}

	id, err := s.Create("policies", []byte(`{"name":"返费上限"}`))
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if _, ok := objects.data["qtrecurit/policies.json"]; !ok {
		t.Fatalf("对象键应为 qtrecurit/policies.json，实际 %v", keys(objects.data))
	}

	got, err := s.Get("policies", id)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if !strings.Contains(string(got), "返费上限") {
		t.Errorf("读回的记录不含写入内容：%s", got)
	}

	// 写后读得回：新建一个 Store 实例，模拟另一个实例/另一次启动
	s2 := &ossStore{objects: objects, key: "qtrecurit"}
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

	if err := s2.Update("policies", id, []byte(`{"name":"返费上限（2026）"}`)); err != nil {
		t.Fatalf("Update: %v", err)
	}
	if err := s2.Delete("policies", id); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	empty, err := s2.List("policies")
	if err != nil {
		t.Fatalf("List after delete: %v", err)
	}
	if string(empty) != "[]" {
		t.Errorf("删除后应为空数组，实际 %s", empty)
	}
}

// 读失败必须报错，不能吞成空集合——否则线上会静默丢数据。
func TestOSSStoreReadErrorFails(t *testing.T) {
	s := &ossStore{objects: &fakeObjects{data: map[string][]byte{}, getErr: errors.New("403 AccessDenied")}, key: ""}
	if _, err := s.List("policies"); err == nil {
		t.Fatal("读失败应报错")
	}
}

// 对象不存在按空集合起步。
func TestOSSStoreMissingObjectIsEmpty(t *testing.T) {
	s := &ossStore{objects: newFakeObjects(), key: ""}
	out, err := s.List("criteria")
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if string(out) != "[]" {
		t.Errorf("空集合应为 []，实际 %s", out)
	}
}

func keys(m map[string][]byte) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	return out
}
