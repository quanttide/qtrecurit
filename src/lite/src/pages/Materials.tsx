import SectionView from '../components/SectionView'
import { sectionsOf } from '../models/assessment'

// 投递材料（压入页）：简历要求与求职信要求，文字取自 site 报名页
function Materials() {
  const sections = sectionsOf('resume', 'cover-letter')

  return (
    <>
      {sections.map((item) => (
        <SectionView key={item.name} section={item} />
      ))}
    </>
  )
}

export default Materials
