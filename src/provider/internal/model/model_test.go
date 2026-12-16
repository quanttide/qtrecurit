package model

import (
	"encoding/json"
	"testing"
)

// TestCandidateContract 验证候选人档案契约：评估字段与信任字段同构——
// 评估记录（考核分层、问卷分析）与信任记录（历史行为、背调、推荐信）
// 共用 Record 单元，均可被序列化为统一 JSON。
func TestCandidateContract(t *testing.T) {
	cand := Candidate{
		ID:    "c1",
		Name:  "张三",
		Level: "实训生",
		Track: "T0-A",
		Records: []Record{
			// 评估记录：筛选评估产出
			{Type: "问卷分析", Title: "责任心问卷", Description: "结构化问卷分析结果", Date: "2026-08-01", Source: "CLI 采集", Status: "done"},
			// 信任记录：评估沉淀为信任档案的记录
			{Type: "历史行为", Title: "实训项目交付", Description: "按时交付数据分析任务", Date: "2026-08-05", Source: "考核沉淀", Status: "done"},
			{Type: "背调", Title: "指导者背调", Description: "直接指导者评价", Date: "2026-08-08", Source: "背调报告", Status: "done"},
		},
		CreatedAt: "2026-08-09T00:00:00Z",
		UpdatedAt: "2026-08-09T00:00:00Z",
	}

	data, err := json.Marshal(cand)
	if err != nil {
		t.Fatalf("marshal candidate: %v", err)
	}

	var decoded Candidate
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("unmarshal candidate: %v", err)
	}
	if decoded.Name != "张三" || decoded.Level != "实训生" || decoded.Track != "T0-A" {
		t.Errorf("scalar fields mismatch: %+v", decoded)
	}
	if len(decoded.Records) != 3 {
		t.Fatalf("got %d records, want 3", len(decoded.Records))
	}
	// 同构校验：评估与信任记录字段结构一致
	first := decoded.Records[0]
	trust := decoded.Records[1]
	if first.Type == "" || first.Title == "" || first.Source == "" || first.Status == "" {
		t.Errorf("evaluation record fields incomplete: %+v", first)
	}
	if trust.Type != "历史行为" || trust.Source != "考核沉淀" {
		t.Errorf("trust record mismatch: %+v", trust)
	}
}

// TestCriteriaContract 验证考评标准只读资源的契约字段。
func TestCriteriaContract(t *testing.T) {
	policy := Policy{ID: "policy-philosophy", Title: "选人理念", Content: "……", Status: "active"}
	criterion := Criterion{ID: "criterion-responsibility", Title: "责任心", Description: "……", Status: "active"}
	section := Section{
		Name:  "tiers",
		Title: "三级漏斗",
		Blocks: []Block{
			{Kind: "p", Text: "上一级不过，淘汰到下一级。"},
			{Kind: "tiers", Tiers: []Tier{{Name: "标准模式", Owner: "量潮科技", Description: "完成客户付费任务"}}},
		},
	}

	for name, v := range map[string]any{"policy": policy, "criterion": criterion, "section": section} {
		data, err := json.Marshal(v)
		if err != nil {
			t.Fatalf("marshal %s: %v", name, err)
		}
		if len(data) == 0 {
			t.Errorf("%s: empty json", name)
		}
	}
}

// TestApplicationContract 验证申请契约形状：按模式使用工作计划字段，空可选字段省略。
func TestApplicationContract(t *testing.T) {
	app := Application{
		ID:             "app-1",
		Status:         "submitted",
		Mode:           "标准模式",
		Name:           "张三",
		Email:          "zhangsan@example.com",
		InternshipType: "正式实习",
		JobType:        "技术类",
		WorkPlan: WorkPlan{
			Directions: []string{"量潮数据"},
			Task:       "完成客户付费任务",
			Support:    "不需要，独立完成",
		},
		CreatedAt: "2026-12-16T00:00:00Z",
		UpdatedAt: "2026-12-16T00:00:00Z",
	}
	data, err := json.Marshal(app)
	if err != nil {
		t.Fatalf("marshal application: %v", err)
	}
	var decoded map[string]any
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("unmarshal application: %v", err)
	}
	if decoded["mode"] != "标准模式" || decoded["status"] != "submitted" {
		t.Errorf("scalar fields mismatch: %v", decoded)
	}
	if _, ok := decoded["school"]; ok {
		t.Errorf("empty school must be omitted")
	}
	plan, ok := decoded["work_plan"].(map[string]any)
	if !ok {
		t.Fatalf("work_plan must be an object, got %v", decoded["work_plan"])
	}
	if plan["task"] != "完成客户付费任务" {
		t.Errorf("task mismatch: %v", plan["task"])
	}
	for _, key := range []string{"course", "customers", "channels", "expected_referrals", "plan", "output", "deadline"} {
		if _, ok := plan[key]; ok {
			t.Errorf("cross-mode field %s must be omitted, got %v", key, plan[key])
		}
	}
}

// TestCriteriaFieldsAlignWithSeedData 验证模型字段与种子数据 records 同构：
// 每条记录只含 id/title/content|description/status。
func TestCriteriaFieldsAlignWithSeedData(t *testing.T) {
	policy := Policy{ID: "p", Title: "t", Content: "c", Status: "s"}
	data, _ := json.Marshal(policy)
	var fields map[string]any
	json.Unmarshal(data, &fields)
	if len(fields) != 4 {
		t.Errorf("policy: got %d fields %v, want 4 (id/title/content/status)", len(fields), fields)
	}

	criterion := Criterion{ID: "c", Title: "t", Description: "d", Status: "s"}
	data, _ = json.Marshal(criterion)
	fields = map[string]any{}
	json.Unmarshal(data, &fields)
	if len(fields) != 4 {
		t.Errorf("criterion: got %d fields %v, want 4 (id/title/description/status)", len(fields), fields)
	}

}

// TestPositionContract 验证岗位契约：证据要求与考核映射的字段形状——
// record_types 与 gate:true 保留，未定稿的映射字段省略，空 description 不输出。
func TestPositionContract(t *testing.T) {
	position := Position{
		ID:         "data-engineer",
		Name:       "数据工程师",
		Employer:   "qtacademy",
		Employment: "实习",
		Category:   "技术类",
		Duty:       "负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。",
		Assessment: PositionAssessment{
			Mode:      "标准",
			Direction: "数据",
			Sections:  []string{"tiers", "process", "scoring"},
		},
		Evidence: []EvidenceRequirement{
			{ID: "paid-task", Title: "客户付费任务", RecordTypes: []string{"考核沉淀"}, Gate: true},
		},
	}
	data, err := json.Marshal(position)
	if err != nil {
		t.Fatalf("marshal position: %v", err)
	}
	var decoded map[string]any
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("unmarshal position: %v", err)
	}
	if decoded["id"] != "data-engineer" || decoded["employer"] != "qtacademy" {
		t.Errorf("scalar fields mismatch: %v", decoded)
	}
	if decoded["duty"] != "负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。" {
		t.Errorf("duty mismatch: %v", decoded["duty"])
	}
	if _, ok := decoded["salary"]; ok {
		t.Errorf("empty salary must be omitted")
	}
	assessment, ok := decoded["assessment"].(map[string]any)
	if !ok {
		t.Fatalf("assessment must be an object, got %v", decoded["assessment"])
	}
	if assessment["mode"] != "标准" || assessment["direction"] != "数据" {
		t.Errorf("assessment mismatch: %v", assessment)
	}
	sections, _ := assessment["sections"].([]any)
	if len(sections) != 3 {
		t.Errorf("sections mismatch: %v", sections)
	}
	evidence, _ := decoded["evidence"].([]any)
	if len(evidence) != 1 {
		t.Fatalf("evidence mismatch: %v", decoded["evidence"])
	}
	req := evidence[0].(map[string]any)
	if req["gate"] != true {
		t.Errorf("gate:true must survive, got %v", req["gate"])
	}
	if _, ok := req["description"]; ok {
		t.Errorf("empty description must be omitted")
	}
}

// TestSectionContract 验证考核说明小节契约与 Lite 的 Section 形状一致：
// 每个块只输出本 kind 用到的字段，ordered:false 也必须保留。
func TestSectionContract(t *testing.T) {
	orderedFalse := false
	section := Section{
		Name:  "resume",
		Title: "简历要求",
		Blocks: []Block{
			{Kind: "p", Text: "一段正文"},
			{Kind: "list", Ordered: &orderedFalse, Items: []Item{{Name: "邮箱", Detail: "使用与本人对应的字母邮箱"}, {Name: "审议结果", Detail: "必须通过", Gate: true}}},
			{Kind: "link", Lead: "参考文章：", Text: "如何制作简历", URL: "https://example.com"},
		},
	}
	data, err := json.Marshal(section)
	if err != nil {
		t.Fatalf("marshal section: %v", err)
	}
	var decoded map[string]any
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("unmarshal section: %v", err)
	}
	if decoded["name"] != "resume" || decoded["title"] != "简历要求" {
		t.Errorf("section fields mismatch: %v", decoded)
	}
	blocks, _ := decoded["blocks"].([]any)
	if len(blocks) != 3 {
		t.Fatalf("got %d blocks, want 3", len(blocks))
	}
	list := blocks[1].(map[string]any)
	if list["kind"] != "list" {
		t.Errorf("block[1].kind = %v, want list", list["kind"])
	}
	if v, ok := list["ordered"]; !ok || v != false {
		t.Errorf("ordered:false must be preserved, got %v (present=%v)", v, ok)
	}
	if _, ok := list["text"]; ok {
		t.Errorf("list block must not emit text field")
	}
	items, _ := list["items"].([]any)
	if len(items) != 2 || items[1].(map[string]any)["gate"] != true {
		t.Errorf("items mismatch: %v", items)
	}
	link := blocks[2].(map[string]any)
	if link["lead"] != "参考文章：" || link["url"] != "https://example.com" {
		t.Errorf("link block mismatch: %v", link)
	}
}
