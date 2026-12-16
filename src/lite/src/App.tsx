import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import AppBar from './components/AppBar'
import TabBar from './components/TabBar'
import Home from './pages/Home'
import Positions from './pages/Positions'
import Scoring from './pages/Scoring'
import Mine from './pages/Mine'
import Process from './pages/Process'
import Teaching from './pages/Teaching'
import Materials from './pages/Materials'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于测试
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.assessment} element={<Home />} />
      <Route path={ROUTE_PATHS.positions} element={<Positions />} />
      <Route path={ROUTE_PATHS.scoring} element={<Scoring />} />
      <Route path={ROUTE_PATHS.mine} element={<Mine />} />
      <Route path={ROUTE_PATHS.process} element={<Process />} />
      <Route path={ROUTE_PATHS.teaching} element={<Teaching />} />
      <Route path={ROUTE_PATHS.materials} element={<Materials />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.assessment} replace />} />
    </Routes>
  )
}

// 外壳：微信式顶栏 + 页签根页底部导航；考核过程、评估标准、课堂模式与投递材料为压入页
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
