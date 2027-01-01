import { section } from '../models/assessment'
import type { Block } from '../models/assessment'
import { HIRING_FLOW } from '../models/display'

function pOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'p' }> => b.kind === 'p')
}
function listOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'list' }> => b.kind === 'list')
}

// 流程帮助页（压入页）：四步流程 + 期末考六条判据 + 面试四维度摘要
function Process() {
  const scoring = section('scoring')
  const teaching = section('teaching')
  const evaluation = section('evaluation')

  const scoringText = scoring && pOf(scoring.blocks)
  const teachingText = teaching && pOf(teaching.blocks)
  const teachingSteps = teaching && listOf(teaching.blocks)
  const dims = evaluation && listOf(evaluation.blocks)

  return (
    <>
      <section className="section">
        <h2>招聘流程</h2>
        <ol className="flowList">
          {HIRING_FLOW.map((step, index) => (
            <li className="flowNode" key={step.name}>
              <div className="stepHead">
                <span className="stepNum">{index + 1}</span>
                <span className="stepName">{step.name}</span>
              </div>
              <p className="stepDetail">{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section">
        <h2>期末考六条判据</h2>
        {teachingText && <p>{teachingText.text}</p>}
        {scoringText && <p>{scoringText.text}</p>}
        {teachingSteps && (
          <ol>
            {teachingSteps.items.map((item) => (
              <li key={item.name}>
                <strong>{item.name}</strong>：{item.detail}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="section">
        <h2>面试四维度</h2>
        {dims && (
          <div className="dimGrid">
            {dims.items.map((item) => (
              <div className="dimCard" key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export default Process
