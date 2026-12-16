import SectionView from '../components/SectionView'
import { section } from '../models/assessment'
import { MATERIAL_EXAMPLES } from '../models/display'

// 示意案例：只示范写法，投递时替换成真实信息；反例/正例标签着色区分
function tagClass(label: string) {
  if (label === '反例') return 'exampleTag bad'
  if (label === '正例') return 'exampleTag good'
  return 'exampleTag'
}

function ExampleGroups({ after }: { after: 'resume' | 'cover-letter' }) {
  return (
    <>
      {MATERIAL_EXAMPLES.filter(group => group.after === after).map(group => (
        <div className="exampleCard" key={group.title}>
          <h3 className="exampleTitle">{group.title}</h3>
          {group.items.map((item, index) => (
            <div className="exampleItem" key={index}>
              <span className={tagClass(item.label)}>{item.label}</span>
              <p className="exampleText">{item.text}</p>
            </div>
          ))}
        </div>
      ))}
    </>
  )
}

// 投递材料（压入页）：简历与求职信两节保持正本原文，其后各接少量示意案例——
// 示意只辅助理解要求，不建简历编辑器，不做材料提交
function Materials() {
  const resume = section('resume')
  const coverLetter = section('cover-letter')

  return (
    <>
      {resume && <SectionView section={resume} />}
      <div className="section">
        <p className="exampleNote">
          以下示意仅示范写法，投递时替换成你的真实经历与信息。
        </p>
        <ExampleGroups after="resume" />
      </div>
      {coverLetter && <SectionView section={coverLetter} />}
      <div className="section">
        <ExampleGroups after="cover-letter" />
      </div>
    </>
  )
}

export default Materials
