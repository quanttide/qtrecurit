import { Link } from 'react-router-dom'
import SectionView from '../components/SectionView'
import { section, sectionsOf } from '../models/assessment'
import { ROUTE_PATHS } from '../routes'

// 考核台入口：标签取自各页小节标题原文，只换载体不改写
const ENTRIES = [
  { to: ROUTE_PATHS.process, label: '具体的考核过程' },
  { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  { to: ROUTE_PATHS.teaching, label: '教学实习考核标准' },
  { to: ROUTE_PATHS.materials, label: '简历要求' },
  { to: ROUTE_PATHS.materials, label: '求职信要求' },
]

// 考核台（页签根页）：三级漏斗在前，接着是通往各页的入口，再往下是心态、支持资源与预期
function Home() {
  const overview = section('overview')
  const tiers = section('tiers')
  const rest = sectionsOf('mindset', 'support', 'expectation')

  return (
    <>
      {overview && <SectionView section={overview} />}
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
