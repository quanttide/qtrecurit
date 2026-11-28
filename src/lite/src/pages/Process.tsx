import { Link } from 'react-router-dom'
import SectionView from '../components/SectionView'
import { sectionsOf } from '../models/assessment'
import { ROUTE_PATHS } from '../routes'

// 考核过程（压入页）：题目背景 + 五步；末尾接评估标准的入口，
// 承接第 5 步「评估标准与评估之后的结果见下节」
function Process() {
  const sections = sectionsOf('brief', 'process')

  return (
    <>
      {sections.map((item) => (
        <SectionView key={item.name} section={item} />
      ))}
      <nav className="entryRow" aria-label="考核内容">
        <Link to={ROUTE_PATHS.scoring} className="entryLink">
          评估标准与结果 →
        </Link>
      </nav>
    </>
  )
}

export default Process
