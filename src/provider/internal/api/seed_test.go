package api

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/quanttide/qtrecurit-provider/internal/model"
)

// TestCommittedSeedsConsistent 守卫正本种子：种子是手维护的，键名、契约形状
// 与引用关系改坏了要在发布前拦住（assessments 由脚本生成，positions 手维护）。
func TestCommittedSeedsConsistent(t *testing.T) {
	seedDir := filepath.Join("..", "..", "seed")

	// assessments：键与小节 name 一一对应，标题与块非空
	assessmentKeys := readRecordKeys(t, filepath.Join(seedDir, "assessments.json"))
	if len(assessmentKeys) == 0 {
		t.Fatal("assessments seed is empty")
	}
	for key, raw := range assessmentKeys {
		var section model.Section
		if err := json.Unmarshal(raw, &section); err != nil {
			t.Errorf("assessments[%s]: parse: %v", key, err)
			continue
		}
		if section.Name != key {
			t.Errorf("assessments[%s]: name = %q, want key", key, section.Name)
		}
		if section.Title == "" {
			t.Errorf("assessments[%s]: empty title", key)
		}
		// blocks 允许为空：overview 是页首标题小节，无直属段落（正本如此，非损坏）
	}

	// positions：键与岗位 id 一致；雇主与名称非空；证据要求完整；
	// 考核小节引用必须存在于 assessments（映射定稿填入后由本条把关）
	raw, err := os.ReadFile(filepath.Join(seedDir, "positions.json"))
	if err != nil {
		t.Fatalf("read positions seed: %v", err)
	}
	var positions struct {
		Records map[string]json.RawMessage `json:"records"`
	}
	if err := json.Unmarshal(raw, &positions); err != nil {
		t.Fatalf("parse positions seed: %v", err)
	}
	if len(positions.Records) == 0 {
		t.Fatal("positions seed is empty")
	}
	for key, record := range positions.Records {
		var position model.Position
		if err := json.Unmarshal(record, &position); err != nil {
			t.Errorf("positions[%s]: parse: %v", key, err)
			continue
		}
		if position.ID != key {
			t.Errorf("positions[%s]: id = %q, want key", key, position.ID)
		}
		if position.Name == "" || position.Employer == "" {
			t.Errorf("positions[%s]: name/employer incomplete: %+v", key, position)
		}
		if position.Duty == "" {
			t.Errorf("positions[%s]: empty duty（广告面字段由 site 岗位正本同步）", key)
		}
		for _, req := range position.Evidence {
			if req.ID == "" || req.Title == "" {
				t.Errorf("positions[%s]: evidence %q: id/title incomplete", key, req.ID)
			}
			if len(req.RecordTypes) == 0 {
				t.Errorf("positions[%s]: evidence %q: record_types empty (never matches)", key, req.ID)
			}
		}
		for _, name := range position.Assessment.Sections {
			if _, ok := assessmentKeys[name]; !ok {
				t.Errorf("positions[%s]: assessment section %q not in assessments seed", key, name)
			}
		}
	}
}

func readRecordKeys(t *testing.T, path string) map[string]json.RawMessage {
	t.Helper()
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	var wrapper struct {
		Records map[string]json.RawMessage `json:"records"`
	}
	if err := json.Unmarshal(raw, &wrapper); err != nil {
		t.Fatalf("parse %s: %v", path, err)
	}
	if len(wrapper.Records) == 0 {
		t.Fatalf("%s: empty records", path)
	}
	return wrapper.Records
}
