import SectionView from '../components/SectionView'
import { sectionsOf } from '../models/assessment'

// 评分（页签根页）：先看我们怎么评（四维度），再看成果怎么算分（四项，第四项是闸门）
function Scoring() {
  const sections = sectionsOf('evaluation', 'scoring')

  return (
    <>
      {sections.map((item) => (
        <SectionView key={item.name} section={item} />
      ))}
    </>
  )
}

export default Scoring
