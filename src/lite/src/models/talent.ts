// 人才端样例数据：履历页的时间线。取自原型样例；服务端数据接通前按样例渲染。

export type StageKey = 'learn' | 'intern' | 'work'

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
