import { Link } from 'react-router-dom'
import SectionView from '../components/SectionView'
import { section, sectionsOf } from '../models/assessment'
import { CORE_SKETCH } from '../models/display'
import { ROUTE_PATHS } from '../routes'

// 考核台入口：标签取自各页小节标题原文，只换载体不改写
const ENTRIES = [
  { to: ROUTE_PATHS.process, label: '具体的考核过程' },
  { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  { to: ROUTE_PATHS.teaching, label: '课堂模式考核标准' },
  { to: ROUTE_PATHS.materials, label: '简历要求' },
  { to: ROUTE_PATHS.materials, label: '求职信要求' },
]

// 考核台（页签根页）：核心命题 + 甲乙方示意在前，接着三级漏斗与入口行，再往下是心态、支持资源与预期。
// 示意与漏斗都是纯展示，不增加交互
function Home() {
  const overview = section('overview')
  const tiers = section('tiers')
  const rest = sectionsOf('mindset', 'support', 'expectation')

  return (
    <>
      {overview && <SectionView section={overview} />}
      <div className="coreSketch">
        <span className="sketchBox">{CORE_SKETCH.you}</span>
        <span className="sketchEdge">{CORE_SKETCH.edge}</span>
        <span className="sketchBox">{CORE_SKETCH.qt}</span>
      </div>
      {tiers && <SectionView section={tiers} />}
      <nav className="entryRow" aria-label="考核内容">
        {ENTRIES.map((entry) => (
          <Link key={entry.label} to={entry.to} className="entryLink">
            {entry.label} →
          </Link>
        ))}
      </nav>
      {rest.map((item) => (
        <SectionView key={item.name} section={item} />
      ))}
    </>
  )
}

export default Home
