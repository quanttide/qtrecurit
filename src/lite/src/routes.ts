// 路由路径与链接地址的唯一来源
export const ROUTE_PATHS = {
  assessment: '/',
  positions: '/positions',
  scoring: '/scoring',
  mine: '/mine',
  process: '/process',
  teaching: '/teaching',
  materials: '/materials',
} as const

// 底部导航三个页签（顺序即导航顺序：岗位、考核、我的）
// 评分不单独成页签——整个设计以考核为中心，评估标准与评分规则是考核台的压入页
export const TABS = [
  { path: ROUTE_PATHS.positions, label: '岗位', icon: 'position' },
  { path: ROUTE_PATHS.assessment, label: '考核', icon: 'funnel' },
  { path: ROUTE_PATHS.mine, label: '我的', icon: 'mine' },
] as const

export type TabIcon = (typeof TABS)[number]['icon']

// 页签根路径显示底部导航；考核过程、评估标准、课堂模式、投递材料为压入页，按微信惯例隐藏页签
const TAB_PATHS: string[] = [ROUTE_PATHS.assessment, ROUTE_PATHS.positions, ROUTE_PATHS.mine]

export function isTabPath(pathname: string): boolean {
  return TAB_PATHS.includes(pathname)
}
