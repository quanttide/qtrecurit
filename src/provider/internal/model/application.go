package model

// Application 是 Lite 申请表单提交的申请记录。
//
// 字段按表单结构化保存，不接收前端生成的邮件文本；申请与候选人档案分开存，
// 何时转为候选人由内部决定。ID / Status / ReviewNote / CreatedAt / UpdatedAt
// 由服务端维护，客户端提交时会被忽略。
type Application struct {
	ID string `json:"id"`

	// Status 是审核状态：submitted / reviewing / accepted / rejected。
	Status string `json:"status"`

	// Mode 是考核模式：生产实习期末考（旧值仅历史记录可读）。
	Mode string `json:"mode"`

	Name string `json:"name"`

	Email string `json:"email"`

	School string `json:"school,omitempty"`

	// InternshipType 是意向实习类型：实习（教学实习已废止，仅历史记录可读）。
	InternshipType string `json:"internship_type"`

	// JobType 是意向职务类型：技术类 / 产品类 / 市场类 / 职能类 / 管理类。
	JobType string `json:"job_type"`

	// JobTitle 是具体岗位（表单自由填写，可空）。
	JobTitle string `json:"job_title,omitempty"`

	WorkPlan WorkPlan `json:"work_plan"`

	ReviewNote string `json:"review_note,omitempty"`

	CreatedAt string `json:"created_at"`
	UpdatedAt string `json:"updated_at"`
}

// WorkPlan 是工作计划书：现行生产实习期末考使用 directions / task / approach / support / split；
// 旧模式的 course / customers / channels / expected_referrals / plan / output / deadline 仅历史记录可读。
type WorkPlan struct {
	Directions []string `json:"directions,omitempty"`
	Task       string   `json:"task,omitempty"`
	Approach   string   `json:"approach,omitempty"`
	Support    string   `json:"support,omitempty"`
	Split      string   `json:"split,omitempty"`

	// 旧记录字段，仅历史记录可读
	Course            string `json:"course,omitempty"`
	Customers         string `json:"customers,omitempty"`
	Channels          string `json:"channels,omitempty"`
	ExpectedReferrals int    `json:"expected_referrals,omitempty"`
	Plan              string `json:"plan,omitempty"`
	Output            string `json:"output,omitempty"`
	Deadline          string `json:"deadline,omitempty"`
}
