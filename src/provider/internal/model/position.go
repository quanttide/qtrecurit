package model

// 岗位（只读 API）：招聘门户讲清楚的是广告面（职责、薪酬），
// Provider 承载的是证据目标面——这个岗位走哪条考核路径、认什么证据。
// 两面对外同一个契约：广告面字段以 site 岗位正本为准，证据目标面字段在 Provider 维护。
//
// 证据记账的分工：岗位定义「认什么证据」（要求清单），候选人 records 是
// 「证据实例」（评估记录 + 信任记录同构单元）。要求按 Record.type 对实例，
// 匹配判断归消费端（Lite 呈现我有什么/缺什么，Studio 呈现证据齐不齐），
// Provider 只存契约不判匹配；证据实例可跨岗位复用，不被岗位切碎。

// Position 是岗位：证据按岗位积累的记账单位。
type Position struct {
	// ID 是语义键（如 data-engineer），兼容数据键与路由 id。
	ID string `json:"id"`

	// Name 是岗位名。
	Name string `json:"name"`

	// Employer 是雇主 id（招聘门户 employers 的键：qttech / qtacademy）。
	Employer string `json:"employer"`

	// Employment 是用工类型（全职 / 实习 / 兼职），广告面字段。
	Employment string `json:"employment,omitempty"`

	// Category 是岗位类别（技术类 / 产品类 / 市场类 / 职能类 / 管理类 / 科研类），广告面字段。
	Category string `json:"category,omitempty"`

	// Duty 是岗位职责，广告面字段。
	Duty string `json:"duty,omitempty"`

	// Salary 是薪酬待遇，广告面字段；未填时不输出。
	Salary string `json:"salary,omitempty"`

	// Assessment 是考核路径映射：该岗位走哪条考核、看哪几节考核说明。
	// 方向与模式的对应尚未定稿，允许整段为空。
	Assessment PositionAssessment `json:"assessment"`

	// Evidence 是证据要求清单：这个岗位认什么证据；空数组表示尚未定义。
	Evidence []EvidenceRequirement `json:"evidence"`
}

// PositionAssessment 是岗位与考核体系的映射。
type PositionAssessment struct {
	// Mode 是三级漏斗模式（标准 / 众包 / 课堂，见 assessments 的 tiers 小节）。
	Mode string `json:"mode,omitempty"`

	// Direction 是标准模式的考核方向（数据 / 课堂 / 云 / 咨询，即考核题目四方向）。
	Direction string `json:"direction,omitempty"`

	// Sections 是该岗位要看的考核说明小节（assessments 的 name 子集）。
	Sections []string `json:"sections,omitempty"`
}

// EvidenceRequirement 是一条证据要求：岗位对一类证据的认定。
type EvidenceRequirement struct {
	// ID 是证据类型键（如 paid-task）。
	ID string `json:"id"`

	// Title 是证据名（如 客户付费任务）。
	Title string `json:"title"`

	// Description 是补充说明。
	Description string `json:"description,omitempty"`

	// RecordTypes 认哪些 Record.type：候选人 records 中 type 命中即视为证据实例。
	RecordTypes []string `json:"record_types"`

	// Gate 标闸门证据：缺失即不适配该岗位（与评分规则第四项同语义）。
	Gate bool `json:"gate,omitempty"`
}
