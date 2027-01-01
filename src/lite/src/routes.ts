// 路由路径与链接地址的唯一来源
export const ROUTE_PATHS = {
  apply: '/',
  resume: '/resume',
  applyment: '/apply',
  mine: '/mine',
  process: '/process',
} as const

// 底部导航两个页签（顺序即导航顺序：应聘、我的）
// 申请表与流程帮助页是压入页，按微信惯例隐藏页签
export const TABS = [
  { path: ROUTE_PATHS.apply, label: '应聘', icon: 'apply' },
  { path: ROUTE_PATHS.mine, label: '我的', icon: 'mine' },
] as const

export type TabIcon = (typeof TABS)[number]['icon']

// 页签根路径显示底部导航：应聘、我的
const TAB_PATHS: string[] = [ROUTE_PATHS.apply, ROUTE_PATHS.mine]

export function isTabPath(pathname: string): boolean {
  return TAB_PATHS.includes(pathname)
}
