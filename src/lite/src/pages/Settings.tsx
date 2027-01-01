import { useState } from 'react'
import { SETTINGS } from '../models/talent'

// 设置（页签根页）：连接状态一行，三项开关。开关存活在本次页面状态里，后端接通后再落服务端。
function Settings() {
  const initial: Record<string, boolean> = {}
  for (const row of SETTINGS) {
    if (row.kind === 'switch') initial[row.id] = Boolean(row.defaultOn)
  }
  const [switches, setSwitches] = useState<Record<string, boolean>>(initial)

  const toggle = (id: string) => setSwitches((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <div className="talentPage">
      <section className="talentSec">
        <h2 className="talentSecTitle">设置</h2>
        {SETTINGS.map((row) =>
          row.kind === 'status' ? (
            <div className="settingRow" key={row.id}>
              <span>{row.label}</span>
              <span className="settingStatus">{row.value} ●</span>
            </div>
          ) : (
            <div className="settingRow" key={row.id}>
              <span>{row.label}</span>
              <button
                type="button"
                className={`settingSwitch${switches[row.id] ? ' on' : ''}`}
                role="switch"
                aria-checked={switches[row.id]}
                aria-label={row.label}
                onClick={() => toggle(row.id)}
              />
            </div>
          ),
        )}
      </section>
    </div>
  )
}

export default Settings
