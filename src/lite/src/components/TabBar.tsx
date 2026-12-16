import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { TABS, isTabPath, type TabIcon } from '../routes'

// 线性图标：申请=文档、我的=人形；当前页着色
const ICONS: Record<TabIcon, ReactNode> = {
  applyment: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        d="M6 3.5h8l4 4v13H6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M14 3.5v4h4M9 12h6M9 15.5h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  ),
  mine: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  ),
}

// 底部导航（微信式）：图标在上、文字在下，当前页高亮；压入页隐藏
function TabBar() {
  const { pathname } = useLocation()
  if (!isTabPath(pathname)) return null

  return (
    <nav className="tabBar" aria-label="主导航">
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end={tab.path === '/'}
          className={({ isActive }) => `tabItem${isActive ? ' active' : ''}`}
        >
          <span className="tabIcon">{ICONS[tab.icon]}</span>
          <span className="tabLabel">{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default TabBar
