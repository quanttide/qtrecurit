import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import EvidenceSubmitForm from '../components/EvidenceSubmitForm'
import {
  authErrorMessage,
  clearQueryToken,
  fetchMe,
  loadQueryToken,
  saveQueryToken,
  updateMyPosition,
  type Candidate,
} from '../models/candidate'
import { matchEvidence, summarizeEvidence, type EvidenceMatch } from '../models/evidence'
import { fetchPosition, fetchPositions, type Position } from '../models/position'
import { ProviderError } from '../models/provider'
import { ROUTE_PATHS } from '../routes'

// 考核台：候选人的考核工作台——身份、目标岗位、考核路径、证据清单、记录与下一步。
// 规则说明退到帮助页；只做证据覆盖计算，不替甲方评价。

const EMPLOYER_LABELS: Record<string, string> = {
  qttech: '量潮科技',
  qtacademy: '量潮实训基地',
}

const HELP_ENTRIES = [
  { to: ROUTE_PATHS.process, label: '具体的考核过程' },
  { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  { to: ROUTE_PATHS.teaching, label: '课堂模式考核标准' },
  { to: ROUTE_PATHS.materials, label: '投递材料' },
]

// 考核路径里的 sections 小节名 → 帮助页
const SECTION_HELP: Record<string, { to: string; label: string }> = {
  brief: { to: ROUTE_PATHS.process, label: '考核过程' },
  process: { to: ROUTE_PATHS.process, label: '考核过程' },
  evaluation: { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  scoring: { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  teaching: { to: ROUTE_PATHS.teaching, label: '课堂模式考核标准' },
  resume: { to: ROUTE_PATHS.materials, label: '投递材料' },
  'cover-letter': { to: ROUTE_PATHS.materials, label: '投递材料' },
}

function employerLabel(id: string): string {
  return EMPLOYER_LABELS[id] ?? id
}

function helpLinksFor(sections: string[] = []): { to: string; label: string }[] {
  const seen = new Set<string>()
  const links: { to: string; label: string }[] = []
  for (const name of sections) {
    const link = SECTION_HELP[name]
    if (link && !seen.has(link.to)) {
      seen.add(link.to)
      links.push(link)
    }
  }
  return links
}

function nextStepFor(
  candidate: Candidate,
  position: Position | null,
  positionUnavailable: boolean,
  matches: EvidenceMatch[],
): string {
  if (!candidate.position) return '去岗位页查看在招岗位'
  if (positionUnavailable) return '岗位已下架或不存在，去岗位页重新查看'
  if (!position) return ''

  const assessment = position.assessment ?? {}
  const hasPath = Boolean(
    assessment.mode || assessment.direction || (assessment.sections ?? []).length > 0,
  )
  if (!hasPath && matches.length === 0) return '先看考核说明'

  const missingGate = matches.find((match) => match.gate && !match.satisfied)
  if (missingGate) return `优先补齐：${missingGate.requirement.title}`

  const missing = matches.find((match) => !match.satisfied)
  if (missing) return `补齐：${missing.requirement.title}`

  return '等待甲方评估，保持记录更新'
}

function Home() {
  const [token, setToken] = useState(() => loadQueryToken())
  const [input, setInput] = useState('')
  const [candidate, setCandidate] = useState<Candidate | null>(null)
  const [position, setPosition] = useState<Position | null>(null)
  const [positionUnavailable, setPositionUnavailable] = useState(false)
  const [loading, setLoading] = useState(() => Boolean(token))
  const [authError, setAuthError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [availablePositions, setAvailablePositions] = useState<Position[] | null>(null)
  const [selectedPosition, setSelectedPosition] = useState('')
  const [positionError, setPositionError] = useState('')
  const [savingPosition, setSavingPosition] = useState(false)

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    void (async () => {
      try {
        const me = await fetchMe(token, controller.signal)
        if (controller.signal.aborted) return
        setCandidate(me)

        if (me.position) {
          try {
            const pos = await fetchPosition(me.position, controller.signal)
            if (controller.signal.aborted) return
            setPosition(pos)
          } catch (err) {
            if (controller.signal.aborted) return
            if (err instanceof ProviderError && err.status === 404) {
              setPosition(null)
              setPositionUnavailable(true)
            } else {
              throw err
            }
          }
        } else {
          setPosition(null)
        }
      } catch (err) {
        if (controller.signal.aborted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (err instanceof ProviderError && err.status === 401) {
          clearQueryToken()
          setInput(token)
          setToken('')
          setCandidate(null)
          setPosition(null)
          setAuthError(authErrorMessage(err.code))
        } else {
          setLoadError('服务暂时不可用，请稍后再试')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()

    return () => controller.abort()
  }, [token, reloadKey])

  function handleConnect(event: FormEvent) {
    event.preventDefault()
    const value = input.trim()
    if (!value) return
    setAuthError('')
    setLoadError('')
    setCandidate(null)
    setPosition(null)
    setPositionUnavailable(false)
    setLoading(true)
    saveQueryToken(value)
    if (value === token) {
      setReloadKey((key) => key + 1)
    } else {
      setToken(value)
    }
  }

  function handleRetry() {
    setLoadError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function handleChangeToken() {
    clearQueryToken()
    setAuthError('')
    setLoadError('')
    setInput('')
    setToken('')
    setCandidate(null)
    setPosition(null)
    setPositionUnavailable(false)
    setPickerOpen(false)
    setPositionError('')
    setLoading(false)
  }

  function handleAuthFailure(code: string) {
    const current = token
    clearQueryToken()
    setInput(current)
    setToken('')
    setCandidate(null)
    setPosition(null)
    setPositionUnavailable(false)
    setPickerOpen(false)
    setPositionError('')
    setLoading(false)
    setAuthError(authErrorMessage(code))
  }

  async function openPositionPicker() {
    setPositionError('')
    setPickerOpen(true)
    if (availablePositions) {
      const current = candidate?.position ?? ''
      const hasCurrent = availablePositions.some((item) => item.id === current)
      setSelectedPosition(hasCurrent ? current : (availablePositions[0]?.id ?? ''))
      return
    }
    try {
      const list = await fetchPositions()
      setAvailablePositions(list)
      const current = candidate?.position ?? ''
      const hasCurrent = list.some((item) => item.id === current)
      setSelectedPosition(hasCurrent ? current : (list[0]?.id ?? ''))
    } catch {
      setPositionError('岗位列表加载失败，请稍后再试')
    }
  }

  async function handleSetPosition(event: FormEvent) {
    event.preventDefault()
    if (!token || !selectedPosition) return
    setSavingPosition(true)
    setPositionError('')
    try {
      const updated = await updateMyPosition(token, selectedPosition)
      setCandidate(updated)
      setPickerOpen(false)
      setLoading(true)
      setReloadKey((key) => key + 1)
    } catch (err) {
      if (err instanceof ProviderError && err.status === 401) {
        handleAuthFailure(err.code)
        return
      }
      setPositionError('设置目标岗位失败，请稍后再试')
    } finally {
      setSavingPosition(false)
    }
  }

  function renderPositionPicker() {
    return (
      <form className="positionPicker" onSubmit={handleSetPosition}>
        {availablePositions === null ? (
          <p className="assessNotice">正在加载岗位…</p>
        ) : availablePositions.length === 0 ? (
          <p className="assessNotice">暂无可选岗位。</p>
        ) : (
          <select
            aria-label="选择目标岗位"
            className="formInput"
            value={selectedPosition}
            onChange={(event) => setSelectedPosition(event.target.value)}
          >
            {availablePositions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {employerLabel(item.employer)}
              </option>
            ))}
          </select>
        )}
        {positionError && (
          <p className="assessError" role="alert">
            {positionError}
          </p>
        )}
        <div className="formActions">
          <button
            type="submit"
            className="assessButton"
            disabled={savingPosition || !selectedPosition}
          >
            设为目标岗位
          </button>
          <button
            type="button"
            className="assessLinkButton"
            onClick={() => {
              setPickerOpen(false)
              setPositionError('')
            }}
          >
            取消
          </button>
        </div>
      </form>
    )
  }

  const matches =
    candidate && position ? matchEvidence(position.evidence ?? [], candidate.records ?? []) : []
  const progress = summarizeEvidence(matches)
  const assessment = position?.assessment
  const pathLabel = [assessment?.mode, assessment?.direction].filter(Boolean).join(' · ')
  const sectionLinks = helpLinksFor(assessment?.sections ?? [])

  return (
    <>
      <section className="section assessmentPage">
        <h2>我的考核</h2>

        {loading ? (
          <p>正在加载考核…</p>
        ) : loadError ? (
          <div className="assessFail" role="alert">
            <p className="assessFailTitle">考核台加载失败</p>
            <p>{loadError}</p>
            <button type="button" className="assessButton" onClick={handleRetry}>
              重试
            </button>
          </div>
        ) : !candidate ? (
          <form className="accessCard" onSubmit={handleConnect}>
            <p className="accessTitle">凭查询凭证接入考核系统</p>
            {authError && (
              <p className="assessError" role="alert">
                {authError}
              </p>
            )}
            <label className="accessLabel" htmlFor="query-token">
              查询凭证
            </label>
            <input
              id="query-token"
              className="accessInput"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="输入查询凭证"
              autoComplete="off"
            />
            <button type="submit" className="assessButton">
              接入
            </button>
          </form>
        ) : (
          <>
            <div className="assessCard">
              <div>
                <p className="assessName">{candidate.name}</p>
                <p className="assessMeta">
                  {[candidate.level, candidate.track].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button type="button" className="assessLinkButton" onClick={handleChangeToken}>
                更换查询凭证
              </button>
            </div>

            {!candidate.position ? (
              <div className="assessBlock">
                <p className="assessLabel">目标岗位</p>
                <p>未定</p>
                <p>
                  <Link to={ROUTE_PATHS.positions}>去岗位页查看在招岗位 →</Link>
                </p>
                {!pickerOpen ? (
                  <button type="button" className="assessLinkButton" onClick={openPositionPicker}>
                    选择目标岗位
                  </button>
                ) : (
                  renderPositionPicker()
                )}
              </div>
            ) : positionUnavailable ? (
              <div className="assessBlock">
                <p className="assessLabel">目标岗位</p>
                <p className="assessNotice">岗位已下架或不存在</p>
                <p>
                  <Link to={ROUTE_PATHS.positions}>去岗位页重新查看 →</Link>
                </p>
                {!pickerOpen ? (
                  <button type="button" className="assessLinkButton" onClick={openPositionPicker}>
                    更换目标岗位
                  </button>
                ) : (
                  renderPositionPicker()
                )}
              </div>
            ) : position ? (
              <>
                <div className="assessBlock">
                  <p className="assessLabel">目标岗位</p>
                  <div className="assessTargetHead">
                    <p className="assessPosition">
                      {position.name} · {employerLabel(position.employer)}
                    </p>
                    {!pickerOpen ? (
                      <button
                        type="button"
                        className="assessLinkButton"
                        onClick={openPositionPicker}
                      >
                        更换目标岗位
                      </button>
                    ) : null}
                  </div>
                  {pickerOpen && renderPositionPicker()}
                </div>

                <div className="assessBlock">
                  <p className="assessLabel">考核路径</p>
                  <p>{pathLabel || '考核路径待明确'}</p>
                  {sectionLinks.length > 0 && (
                    <p className="assessLinks">
                      相关说明：
                      {sectionLinks.map((link, index) => (
                        <span key={link.to}>
                          {index > 0 && ' / '}
                          <Link to={link.to}>{link.label}</Link>
                        </span>
                      ))}
                    </p>
                  )}
                </div>

                <div className="assessBlock">
                  <p className="assessLabel">证据进度</p>
                  <p className="assessProgress">
                    {progress.satisfied} / {progress.total} · 闸门 {progress.gateSatisfied} /{' '}
                    {progress.gateTotal}
                  </p>
                  {matches.length === 0 ? (
                    <p className="assessNotice">该岗位尚未定义证据要求。</p>
                  ) : (
                    <div className="evidenceList">
                      {matches.map((match) => (
                        <div
                          key={match.requirement.id}
                          className={`evidenceItem ${match.satisfied ? 'have' : 'missing'}${
                            match.gate ? ' gate' : ''
                          }`}
                        >
                          <div className="evidenceHead">
                            <span
                              className={`evidenceState ${match.satisfied ? 'have' : 'missing'}`}
                            >
                              {match.satisfied ? '已具备' : '缺失'}
                            </span>
                            <strong>{match.requirement.title}</strong>
                            {match.gate && <span className="gateMark">★ 闸门</span>}
                          </div>
                          {match.requirement.description && (
                            <p className="evidenceDesc">{match.requirement.description}</p>
                          )}
                          {match.satisfied && (
                            <p className="evidenceHits">
                              命中记录：
                              {match.records.map((record) => record.title || record.type).join('、')}
                            </p>
                          )}
                          {!match.satisfied && (
                            <EvidenceSubmitForm
                              token={token}
                              requirement={match.requirement}
                              onSubmitted={(updated) => setCandidate(updated)}
                              onUnauthorized={handleAuthFailure}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </>
            ) : null}

            <div className="assessBlock">
              <p className="assessLabel">我的记录</p>
              {(candidate.records ?? []).length === 0 ? (
                <p className="assessNotice">暂无记录。</p>
              ) : (
                <ul className="recordList">
                  {(candidate.records ?? []).map((record, index) => (
                    <li key={`${record.type}-${record.title}-${index}`} className="recordItem">
                      <span className="recordType">{record.type}</span>
                      <span className="recordTitle">{record.title}</span>
                      {record.date && <span className="recordMeta"> · {record.date}</span>}
                      {(record.source || record.status) && (
                        <span className="recordMeta">
                          {' · '}
                          {[record.source, record.status].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="assessBlock nextStep">
              <p className="assessLabel">下一步</p>
              <p>{nextStepFor(candidate, position, positionUnavailable, matches)}</p>
            </div>
          </>
        )}

        {!loading && !loadError && (
          <nav className="entryRow" aria-label="考核说明">
            {HELP_ENTRIES.map((entry) => (
              <Link key={entry.label} to={entry.to} className="entryLink">
                {entry.label} →
              </Link>
            ))}
          </nav>
        )}
      </section>
    </>
  )
}

export default Home
