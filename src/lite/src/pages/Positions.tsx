import { useEffect, useState } from 'react'
import { fetchPositions, type Position } from '../models/position'

// 岗位页签：岗位正文不落 Lite 载荷，运行时从 Provider 的 /positions 读取
// （site 岗位正本 → Provider 种子 → OSS → API）。只做浏览，不复制投递流程。
const EMPLOYER_LABELS: Record<string, string> = {
  qttech: '量潮科技',
  qtacademy: '量潮实训基地',
}
const EMPLOYER_ORDER = ['qttech', 'qtacademy']

function employerLabel(id: string): string {
  return EMPLOYER_LABELS[id] ?? id
}

function Positions() {
  const [positions, setPositions] = useState<Position[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchPositions(controller.signal)
      .then((items) => {
        setPositions(items)
        setFailed(false)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setFailed(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const groups = EMPLOYER_ORDER.map((id) => ({
    id,
    label: employerLabel(id),
    items: positions.filter((position) => position.employer === id),
  }))
    .filter((group) => group.items.length > 0)
  const extra = positions.filter((position) => !EMPLOYER_ORDER.includes(position.employer))
  if (extra.length > 0) {
    groups.push({
      id: 'other',
      label: '其他雇主',
      items: extra,
    })
  }

  return (
    <section className="section">
      <h2>在招岗位</h2>
      {loading && <p>正在加载岗位…</p>}
      {!loading && failed && <p>岗位暂时加载不出来，请稍后再试。</p>}
      {!loading && !failed && positions.length === 0 && <p>暂无在招岗位。</p>}
      {groups.map((group) => (
        <div key={group.id} className="positionGroup">
          <h3>{group.label}</h3>
          <div className="positionList">
            {group.items.map((position) => (
              <article key={position.id} className="positionCard">
                <div className="positionHead">
                  <h4>{position.name}</h4>
                  {position.category && (
                    <span className="positionCategory">{position.category}</span>
                  )}
                </div>
                {position.duty && <p>{position.duty}</p>}
                {position.salary && (
                  <p className="positionSalary">
                    <strong>薪酬待遇</strong>：{position.salary}
                  </p>
                )}
                <p className="positionTags">
                  {[position.employment, position.category].filter(Boolean).map((tag) => (
                    <span key={tag} className="positionTag">
                      {tag}
                    </span>
                  ))}
                </p>
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

export default Positions
