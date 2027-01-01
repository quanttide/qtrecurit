import { section } from '../models/assessment'
import type { Block } from '../models/assessment'

function pOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'p' }> => b.kind === 'p')
}
function psOf(blocks: Block[]) {
  return blocks.filter((b): b is Extract<Block, { kind: 'p' }> => b.kind === 'p')
}
function listOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'list' }> => b.kind === 'list')
}

// 评分（压入页）：观察维度与评分规则分开呈现——维度是“我们看什么”，规则是“成果怎么算分”。
// 四项规则组织成 01–04 结构图（分档评分/必须通过），第四项闸门单独标注；通过后的去向单独展示
function Scoring() {
  const evaluation = section('evaluation')
  const scoring = section('scoring')

  if (!evaluation || !scoring) return null
  const evalIntro = pOf(evaluation.blocks)
  const dims = listOf(evaluation.blocks)
  const outcome = psOf(evaluation.blocks)[1]
  const scoringIntro = pOf(scoring.blocks)
  const rules = listOf(scoring.blocks)

  return (
    <>
      <section className="section">
        <h2>{evaluation.title}</h2>
        {evalIntro && <p>{evalIntro.text}</p>}
        {dims && (
          <div className="dimGrid">
            {dims.items.map(item => (
              <div className="dimCard" key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        )}
        {outcome && (
          <div className="outcomeBlock">
            <p className="outcomeLabel">结果去向</p>
            <p>{outcome.text}</p>
          </div>
        )}
      </section>
      <section className="section">
        <h2>{scoring.title}</h2>
        {scoringIntro && <p>{scoringIntro.text}</p>}
        {rules && (
          <ol className="scoreList">
            {rules.items.map((item, index) => (
              <li className={item.gate ? 'scoreRow gate' : 'scoreRow'} key={item.name}>
                <span className="scoreNum">{String(index + 1).padStart(2, '0')}</span>
                <div className="scoreBody">
                  <p className="scoreName">{item.name}</p>
                  <p className="scoreDetail">{item.detail}</p>
                </div>
                <span className={item.gate ? 'scoreTag gateTag' : 'scoreTag tiered'}>
                  {item.gate ? '必须通过' : '分档评分'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}

export default Scoring
