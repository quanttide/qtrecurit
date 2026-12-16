import { Link } from 'react-router-dom'
import SectionView from '../components/SectionView'
import { section } from '../models/assessment'
import type { Block } from '../models/assessment'
import { STEP_RESULTS } from '../models/display'
import { ROUTE_PATHS } from '../routes'

// 从小节里取块：页面按块重组呈现，块内文字保持正本原文
function pOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'p' }> => b.kind === 'p')
}
function listOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'list' }> => b.kind === 'list')
}

// 考核过程（压入页）：题目背景保持原文，五步从列表改排为流程节点——
// 每步展示步骤名、该步要做什么（正本原文）与产生什么结果（展示层标注）；末尾接评估标准的入口
function Process() {
  const brief = section('brief')
  const proc = section('process')

  if (!proc) return null
  const intro = pOf(proc.blocks)
  const list = listOf(proc.blocks)

  return (
    <>
      {brief && <SectionView section={brief} />}
      <section className="section">
        <h2>{proc.title}</h2>
        {intro && <p>{intro.text}</p>}
        {list && (
          <ol className="flowList">
            {list.items.map((item, index) => {
              const step = STEP_RESULTS.find(s => s.name === item.name)
              return (
                <li className="flowNode" key={item.name}>
                  <div className="stepHead">
                    <span className="stepNum">{index + 1}</span>
                    <span className="stepName">{item.name}</span>
                  </div>
                  <p className="stepDetail">{item.detail}</p>
                  {step && <p className="stepResult">结果：{step.result}</p>}
                </li>
              )
            })}
          </ol>
        )}
      </section>
      <nav className="entryRow" aria-label="考核内容">
        <Link to={ROUTE_PATHS.scoring} className="entryLink">
          评估标准与结果 →
        </Link>
      </nav>
    </>
  )
}

export default Process
