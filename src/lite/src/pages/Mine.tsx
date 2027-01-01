import { useState, type FormEvent } from 'react'
import {
  applicationStage,
  describeError,
  getMyApplication,
  type ApplicationRecord,
} from '../services/applications'

// 我的（页签根页）：本人凭编号与查询凭证看申请进度，按状态显示当前阶段与下一步。
// 凭证只在本次表单输入与请求里使用，不写入 localStorage。
function Mine() {
  const [id, setId] = useState('')
  const [token, setToken] = useState('')
  const [querying, setQuerying] = useState(false)
  const [error, setError] = useState('')
  const [record, setRecord] = useState<ApplicationRecord | null>(null)

  async function query(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setRecord(null)
    setQuerying(true)
    try {
      const result = await getMyApplication(id, token)
      setRecord(result)
    } catch (err) {
      setError(describeError(err))
    } finally {
      setQuerying(false)
    }
  }

  const stage = record ? applicationStage(record.status) : null

  return (
    <div className="minePage">
      <section className="mineCard mineQuery">
        <h2 className="mineHeading">看我的申请进度</h2>
        <p className="mineRow">输入申请编号与查询凭证，查看当前阶段与下一步。</p>
        <form onSubmit={(event) => void query(event)}>
          <label htmlFor="mine-id">申请编号</label>
          <input
            id="mine-id"
            value={id}
            autoComplete="off"
            onChange={(event) => setId(event.target.value)}
          />
          <label htmlFor="mine-token">查询凭证</label>
          <input
            id="mine-token"
            value={token}
            autoComplete="off"
            onChange={(event) => setToken(event.target.value)}
          />
          <div className="btns">
            <button type="submit" className="b1" disabled={querying}>
              {querying ? '查询中…' : '查询进度'}
            </button>
          </div>
        </form>

        {!record && !error && (
          <p className="mineRow">还没有查询数据，输入编号与凭证后显示当前阶段与下一步。</p>
        )}

        {error && (
          <p className="miss" role="alert">
            {error}
          </p>
        )}

        {record && stage && (
          <div className="mineResult" aria-live="polite">
            <p className="mineRow">
              当前阶段：<strong>{stage.stage}</strong>
            </p>
            <p className="mineRow">下一步：{stage.next}</p>
            {record.reviewNote && <p className="mineRow">审核回复：{record.reviewNote}</p>}
          </div>
        )}
      </section>
    </div>
  )
}

export default Mine
