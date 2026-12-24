// 人才端样例数据：应聘页的身份、投递资格、能力画像与匹配岗位，履历页的时间线，设置页的开关。
// 取自 data/roadmap/qtrecurit/prototype-talent.html 的原型内容；岗位匹配与履历暂无后端接口，
// 服务端数据接通前按样例渲染，页面结构不随数据来源改变。

export type MatchLevel = 'hi' | 'mid' | 'lo'
export type StageKey = 'learn' | 'intern' | 'work'

export const PROFILE = {
  name: '林同学',
  initial: '林',
  stage: '实训阶段',
  direction: '数据',
} as const

export const ELIGIBILITY = {
  lead: '已获实训证明 → 可投实习类岗位：',
  counts: [
    { text: '2个可投', tone: 'ok' },
    { text: '1个差条件', tone: 'warn' },
  ],
  note: '距实习证明 71天',
} as const

export const CAPABILITY = {
  score: 71,
  note: '综合分 · 差23分过线',
} as const

export interface WhyPart {
  text: string
  tone?: 'ok' | 'warn'
}

export interface JobDetailLine {
  label: string
  text: string
}

export interface MatchedPosition {
  id: string
  title: string
  match: { level: MatchLevel; label: string }
  meta: string
  whyLead?: string
  why?: WhyPart[]
  locked?: string
  applyable: boolean
  detail: {
    meta: string
    lines: JobDetailLine[]
  }
}

export const MATCHED_POSITIONS: MatchedPosition[] = [
  {
    id: 'data-engineering-intern',
    title: '数据工程实习生',
    match: { level: 'hi', label: '匹配 92%' },
    meta: '量潮实训基地 · 实习 · 组队参与',
    whyLead: '匹配理由：',
    why: [
      { text: '命中「数据清洗 / 数据蓝图」· 交付 ' },
      { text: '82 ✓', tone: 'ok' },
      { text: ' · 协作 ' },
      { text: '74 ✓', tone: 'ok' },
    ],
    applyable: true,
    detail: {
      meta: '量潮实训基地 · 实习 · 微型创业式考核',
      lines: [
        { label: '投递要求', text: '实训证明(满1月)✓ · 方向数据✓ · 交付分≥80✓' },
        { label: '过程', text: '组队 → 认领任务 → 交付 → 评审计分 → 满3月发实习证明 → 择优转正式实习。' },
        { label: '说明', text: '不保就业，按空缺择优录取。' },
      ],
    },
  },
  {
    id: 'crowd-data-recipe',
    title: '众包任务 · 数据配方整理',
    match: { level: 'mid', label: '匹配 74%' },
    meta: '量潮众包 · 按成交分成',
    whyLead: '匹配理由：',
    why: [
      { text: '命中「数据蓝图」· 交付 ' },
      { text: '82 ✓', tone: 'ok' },
      { text: ' · 协作 ' },
      { text: '74（建议 +1 个协作任务）', tone: 'warn' },
    ],
    applyable: true,
    detail: {
      meta: '量潮众包 · 按成交分成',
      lines: [
        { label: '投递要求', text: '实训证明(满1月)✓ · 方向数据✓' },
        { label: '过程', text: '认领任务 → 整理数据配方 → 按客户成交分成。' },
        { label: '说明', text: '按客户首购实付 10% 提成，累计满 100 元现金结算；不保就业，按空缺择优录取。' },
      ],
    },
  },
  {
    id: 'data-engineer-fulltime',
    title: '全职 · 数据工程师',
    match: { level: 'lo', label: '差条件' },
    meta: '量潮科技 · 全职',
    locked: '🔒 需「实习证明」+ 正式实习考核通过 · 还差 71 天',
    applyable: false,
    detail: {
      meta: '量潮科技 · 全职',
      lines: [
        { label: '投递要求', text: '实习证明(满1月)✓ · 正式实习考核通过✓（还差 71 天）' },
        { label: '过程', text: '标准模式考核 → 三级代表大会与创始人审议。' },
        { label: '说明', text: '不保就业，按空缺择优录取。' },
      ],
    },
  },
]

export const STAGE_LABELS: Record<StageKey, string> = {
  learn: '学习成果',
  intern: '实习成果',
  work: '工作成果',
}

export interface Achievement {
  id: string
  title: string
  stage: StageKey
  visibility: 'pub' | 'pri'
  detail: string
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'customer-dashboard',
    title: '量潮数据·客户看板模块',
    stage: 'work',
    visibility: 'pub',
    detail: '正式项目 · 2025-12 · 量潮数据',
  },
  {
    id: 'retail-dataset',
    title: '数据蓝图·零售数据集',
    stage: 'learn',
    visibility: 'pub',
    detail: '数据工程实践 · 2025-10 · 已上线',
  },
  {
    id: 'pr-208',
    title: 'PR#208 文档重构',
    stage: 'intern',
    visibility: 'pub',
    detail: '量潮课堂 site · 2025-09 · 已合并',
  },
  {
    id: 'cleaning-pipeline',
    title: '清洗管道脚本',
    stage: 'learn',
    visibility: 'pri',
    detail: '生产实习 · 客户任务 · 2025-08',
  },
]

export interface SettingRow {
  id: string
  label: string
  kind: 'status' | 'switch'
  value?: string
  defaultOn?: boolean
}

export const SETTINGS: SettingRow[] = [
  { id: 'sync', label: '学习云数据同步', kind: 'status', value: '已连接' },
  { id: 'public-resume', label: '允许雇主查看公开履历', kind: 'switch', defaultOn: true },
  { id: 'matching', label: '参与岗位撮合推荐', kind: 'switch', defaultOn: true },
  { id: 'notify', label: '投递状态通知', kind: 'switch', defaultOn: false },
]
