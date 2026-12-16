import { MINE_STATUS } from '../models/display'

// 我的（页签根页）：档案服务的状态卡——状态、服务名、接入后可看什么、凭证怎么用。
// Provider 接通后在此凭查询凭证呈现评估记录与信任记录，此前不放假数据
function Mine() {
  const status = MINE_STATUS

  return (
    <div className="mineCard">
      <p className="mineState">{status.state}</p>
      <p className="mineService">{status.service}</p>
      <p className="mineRow">接入后可查看：{status.afterAccess.join('、')}</p>
      <p className="mineRow">查询方式：{status.queryBy}</p>
    </div>
  )
}

export default Mine
