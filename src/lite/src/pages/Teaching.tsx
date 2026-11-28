import SectionView from '../components/SectionView'
import { sectionsOf } from '../models/assessment'

// 教学实习考核标准（压入页）：正式考核的青春版，结构相同只降难度
function Teaching() {
  const sections = sectionsOf('teaching')

  return (
    <>
      {sections.map((item) => (
        <SectionView key={item.name} section={item} />
      ))}
    </>
  )
}

export default Teaching
