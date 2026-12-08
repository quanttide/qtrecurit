import SectionView from '../components/SectionView'
import { sectionsOf } from '../models/assessment'

// 课堂模式考核标准（压入页）：任选一个课程，完成一个完整的作品，选拔班委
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
