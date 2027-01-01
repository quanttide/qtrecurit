import { section } from '../models/assessment'
import type { Block } from '../models/assessment'
import { TEACHING_KEYS } from '../models/display'

function pOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'p' }> => b.kind === 'p')
}
function listOf(blocks: Block[]) {
  return blocks.find((b): b is Extract<Block, { kind: 'list' }> => b.kind === 'list')
}

// 笔试：生产实习课程期末考（压入页）：期末考四步排成参与路径——每步环节名 + 正本原文，
// 「交付」与「复盘」两处高亮关键：让客户真的用上；提交工作成果与过程
function Teaching() {
  const teaching = section('teaching')
  if (!teaching) return null
  const intro = pOf(teaching.blocks)
  const list = listOf(teaching.blocks)

  return (
    <section className="section">
      <h2>{teaching.title}</h2>
      {intro && <p>{intro.text}</p>}
      {list && (
        <ol className="pathList">
          {list.items.map((item, index) => {
            const key = TEACHING_KEYS.find(k => k.name === item.name)
            return (
              <li className="pathStep" key={item.name}>
                <div className="stepHead">
                  <span className="stepNum">{index + 1}</span>
                  <span className="stepName">{item.name}</span>
                </div>
                <p className="stepDetail">{item.detail}</p>
                {key && <p className="pathCallout">{key.note}</p>}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default Teaching
