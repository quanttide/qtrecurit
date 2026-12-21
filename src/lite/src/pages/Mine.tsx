import { useState, type FormEvent } from 'react'
import { MINE_STATUS } from '../models/display'
import {
  describeError,
  getMyApplication,
  statusLabel,
  type ApplicationRecord,
} from '../services/applications'

// 我的（页签根页）：档案服务状态卡 + 本人凭编号与查询凭证看申请进度。
// Provider 接通后在此凭查询凭证呈现评估记录与信任记录，此前不放假数据。
// 凭证只在本次表单输入与请求里使用，不写入 localStorage：本页没有同类草稿需要保存，
// 凭证相当于查询密码，落本地会留在共享设备上；需要保存由用户自己记下。
function Mine() {
  const status = MINE_STATUS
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

  return (
    <div className="minePage">
      <div className="mineCard">
        <p className="mineState">{status.state}</p>
        <p className="mineService">{status.service}</p>
        <p className="mineRow">接入后可查看：{status.afterAccess.join('、')}</p>
        <p className="mineRow">查询方式：{status.queryBy}</p>
      </div>

      <section className="mineCard mineQuery">
        <h3 className="mineHeading">看我的申请进度</h3>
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

        {error && (
          <p className="miss" role="alert">
            {error}
          </p>
        )}

        {record && (
          <div className="mineResult" aria-live="polite">
            <p className="mineRow">
              状态：<strong>{statusLabel(record.status)}</strong>
            </p>
            <p className="mineRow">审核回复：{record.reviewNote || '暂无'}</p>
          </div>
        )}
      </section>
    </div>
  )
}

export default Mine
