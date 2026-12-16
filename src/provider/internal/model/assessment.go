package model

// 考核说明（公开只读）：契约与 Lite 的 src/lite/src/models/assessment.ts 同源，
// 页面只认 Section / Block / Item / Tier 形状；Provider 返回的小节可直接喂给页面。
//
// 字段名与 JSON 结构必须和前端契约保持一致，改动前先对回 TypeScript 定义。

// Section 是考核页/报名页的一个小节，name 兼语义键与路由 id。
type Section struct {
	Name   string  `json:"name"`
	Title  string  `json:"title"`
	Blocks []Block `json:"blocks"`
}

// Block 是小节内的一个块：p（正文段）/ list（列表）/ tiers（三级漏斗）/ link（段末外链）。
// 各 kind 只使用对应字段，omitempty 保证不把别的块类型的字段带出去。
type Block struct {
	Kind string `json:"kind"`

	// p / link 的正文
	Text string `json:"text,omitempty"`

	// list 是否有序；用指针保证 ordered:false 能原样输出
	Ordered *bool `json:"ordered,omitempty"`

	// list 的列表项
	Items []Item `json:"items,omitempty"`

	// tiers 的三级漏斗卡片
	Tiers []Tier `json:"tiers,omitempty"`

	// link 的前置说明与外链地址
	Lead string `json:"lead,omitempty"`
	URL  string `json:"url,omitempty"`
}

// Item 是列表项：name 有则加粗后接全角冒号，gate 标评分规则第四项（必须通过的闸门）。
type Item struct {
	Name   string `json:"name,omitempty"`
	Detail string `json:"detail"`
	Gate   bool   `json:"gate,omitempty"`
}

// Tier 是三级漏斗的一级。
type Tier struct {
	Name        string `json:"name"`
	Owner       string `json:"owner"`
	Description string `json:"description"`
}
