export type Employment = '全职' | '实习' | '兼职'

export type Category = '技术类' | '产品类' | '市场类' | '职能类' | '管理类' | '科研类'

export interface Position {
  // 语义键：Provider 岗位种子与路由 id 共用（岗位广告面正本）
  id: string
  name: string
  employment: Employment
  category: Category
  duty: string
  // 合作雇主岗位挂 employerId；量潮自营岗位不填
  employerId?: string
  salary?: string
  // 需求书要点：其余岗位未补前可缺省
  capabilities?: string[]
  taskPack?: string[]
  acceptance?: string[]
  courseId?: string
}

// 2027-01 起实训基地作为雇主下线，只保留量潮科技的实习岗
export const positions: Position[] = [
  // 量潮科技——实习
  {
    id: 'executive-assistant',
    name: '执行助理',
    employment: '实习',
    category: '管理类',
    duty: '负责高管日程与会议组织、任务跟踪与落实反馈、重要事项跨部门协调等工作。',
    employerId: 'qttech',
  },
  {
    id: 'architect',
    name: '架构师',
    employment: '实习',
    category: '技术类',
    duty: '负责系统整体架构设计与技术选型、演进路线与关键技术攻关；把数据建模与端到端交付纳入同一套工程规范（合并原数据工程师与全栈工程师职责）。',
    employerId: 'qttech',
    capabilities: [
      '把需求磨成规格：第三人照做做不出第二种实现',
      '架构与技术选型：选什么、为什么、以后怎么演进',
      '数据建模与可追溯：每条数追得回出处，能用检查证明',
      '端到端交付：从库到界面到上线跑通',
      '评审与交接：别人提的改动能评，自己的仓库别人能接手',
    ],
    taskPack: [
      '为一门真实业务写架构方案（含选型理由与演进路线）',
      '把仓库规矩复制到第二个项目',
      '把一批数据的验收写成能跑红的检查',
      '评审一次外部 PR 并把结论落进主分支',
    ],
    acceptance: [
      '规格无歧义：第三人照做不产生第二种实现',
      '架构方案能指出三个以后会痛的取舍',
      '验收项能跑出红与绿，人工核对项写明谁核',
      '交付物他人可接手，复现一次即验收',
    ],
    courseId: 'software-engineering',
  },
  {
    id: 'product-manager',
    name: '产品经理',
    employment: '实习',
    category: '产品类',
    duty: '负责产品规划、需求分析、产品设计、产品运营、项目管理及产品市场推广策略制定等工作。',
    employerId: 'qttech',
  },
  {
    id: 'marketing-manager',
    name: '市场经理',
    employment: '实习',
    category: '市场类',
    duty: '负责市场调研、品牌推广、客户关系管理、市场营销策划及销售渠道建设等工作。',
    employerId: 'qttech',
  },
  {
    id: 'admin-manager',
    name: '行政经理',
    employment: '实习',
    category: '职能类',
    duty: '负责财务管理、法务管理、人力资源及其他职能支持工作。',
    employerId: 'qttech',
  },
]

