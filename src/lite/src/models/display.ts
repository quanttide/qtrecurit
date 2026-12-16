// 展示层数据：把规则组织成结构、流程与示例——只改呈现，不改规则。
// 步骤与环节的名称一律锚定 data/assessment 正本（display.test 兜底）；
// 产出、关键标注与示意案例为本层新增文案，不进 data/assessment（那里保持与 site 逐句镜像）。

// 考核过程五步的产出（名称锚定 process 小节列表项，顺序即流程顺序）
export const STEP_RESULTS = [
  { name: '了解动态', result: '明确可选方向' },
  { name: '选定方向', result: '确定考核方向' },
  { name: '申请课题', result: '获得考核任务' },
  { name: '提交成果', result: '形成交付成果' },
  { name: '甲方评估', result: '得到评估结果' },
] as const

// 课堂模式参与路径的两个关键标注（name 锚定 teaching 小节列表项）
export const TEACHING_KEYS = [
  { name: '作品', note: '关键：必须有完整作品，而不只是完成课程学习' },
  { name: '未选拔', note: '关键：选拔不是学习的终点，未选拔仍然可以继续学习' },
] as const

// 考核台核心命题示意：甲乙方关系来自心态节原文（把自己当专业乙方，把量潮当普通甲方）
export const CORE_SKETCH = {
  you: '你 · 乙方',
  qt: '量潮 · 甲方',
  edge: '完成一次客户付费任务，收获客户好评',
} as const

// 我的：档案服务状态卡（该页不在 site 正本镜像内，无逐句约束）
export const MINE_STATUS = {
  state: '尚未接入',
  service: '个人档案服务',
  afterAccess: ['评估记录', '信任记录'],
  queryBy: '查询凭证',
} as const

// 投递材料示意案例：只示范写法，after 标注挂在哪个小节之后
export interface ExampleItem {
  label: string
  text: string
}

export interface ExampleGroup {
  after: 'resume' | 'cover-letter'
  title: string
  items: ExampleItem[]
}

export const MATERIAL_EXAMPLES: ExampleGroup[] = [
  {
    after: 'resume',
    title: '示意 · 基本信息怎么写',
    items: [
      { label: '示意', text: '张三 · 求职意向：技术类实习' },
      { label: '示意', text: '邮箱：zhangsan@example.com——使用与本人对应的字母邮箱' },
      { label: '示意', text: '照片：正式证件照，不用生活照' },
    ],
  },
  {
    after: 'resume',
    title: '示意 · 专业课怎么列',
    items: [
      { label: '示意', text: '××大学 · 数据科学专业 · 2022.09–2026.06' },
      { label: '示意', text: '主修课程：数据结构、机器学习、数据库系统——列出与意向岗位对口的课' },
    ],
  },
  {
    after: 'resume',
    title: '对比 · 亮点经历怎么写',
    items: [
      { label: '反例', text: '负责市场调研，协助团队完成相关工作。' },
      { label: '正例', text: '面向 8 家企业客户做需求访谈，输出 3 份调研纪要，支撑 2 个项目的方案与报价。' },
    ],
  },
  {
    after: 'resume',
    title: '示意 · 技能与证书怎么写',
    items: [
      { label: '示意', text: 'Python：熟练——用课程数据集完成过清洗与可视化作业' },
      { label: '示意', text: '证书：计算机二级（附证明）——技能要给出证书或证明' },
    ],
  },
  {
    after: 'cover-letter',
    title: '示意 · 求职信三段怎么写',
    items: [
      { label: '岗位经验', text: '申请市场类实习：在社团外联部谈成 3 家赞助，独立写过赞助方案。' },
      { label: '协作软件', text: '课程作业用腾讯文档多人协作，社团例会用企业微信和腾讯会议。' },
      { label: 'AI 心得', text: '用 AI 工具整理资料、出初稿，再人工核对事实与数据；我认为企业数据服务的价值是把客户的原始数据变成能支持决策的报表。' },
    ],
  },
]
