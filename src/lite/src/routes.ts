// 路由路径与链接地址的唯一来源
export const ROUTE_PATHS = {
  apply: '/',
  resume: '/resume',
  settings: '/settings',
  applyment: '/apply',
  mine: '/mine',
  process: '/process',
  scoring: '/scoring',
  teaching: '/teaching',
  materials: '/materials',
} as const

// 底部导航三个页签（顺序即导航顺序：应聘、履历、设置）
// 申请表、我的与四个帮助页是压入页，按微信惯例隐藏页签
export const TABS = [
  { path: ROUTE_PATHS.apply, label: '应聘', icon: 'apply' },
  { path: ROUTE_PATHS.resume, label: '履历', icon: 'resume' },
  { path: ROUTE_PATHS.settings, label: '设置', icon: 'settings' },
] as const

export type TabIcon = (typeof TABS)[number]['icon']

// 页签根路径显示底部导航；申请表、我的、考核过程、评估标准、笔试期末考、投递材料为压入页
const TAB_PATHS: string[] = [ROUTE_PATHS.apply, ROUTE_PATHS.resume, ROUTE_PATHS.settings]

export function isTabPath(pathname: string): boolean {
  return TAB_PATHS.includes(pathname)
}
