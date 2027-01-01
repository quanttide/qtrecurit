import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import AppBar from './components/AppBar'
import TabBar from './components/TabBar'
import Apply from './pages/Apply'
import Resume from './pages/Resume'
import Applyment from './pages/Applyment'
import Mine from './pages/Mine'
import Process from './pages/Process'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于测试
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.apply} element={<Apply />} />
      <Route path={ROUTE_PATHS.resume} element={<Resume />} />
      <Route path={ROUTE_PATHS.applyment} element={<Applyment />} />
      <Route path={ROUTE_PATHS.mine} element={<Mine />} />
      <Route path={ROUTE_PATHS.process} element={<Process />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.apply} replace />} />
    </Routes>
  )
}

// 外壳：微信式顶栏 + 页签根页底部导航（应聘 / 我的）；申请表与流程帮助页为压入页
function App() {
  return (
    <BrowserRouter>
      <div className="liteApp">
        <AppBar />
        <main className="liteMain">
          <AppRoutes />
        </main>
        <TabBar />
      </div>
    </BrowserRouter>
  )
}

export default App
