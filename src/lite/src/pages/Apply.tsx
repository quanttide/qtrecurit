import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CAPABILITY, ELIGIBILITY, MATCHED_POSITIONS, PROFILE, type MatchedPosition } from '../models/talent'
import { ROUTE_PATHS } from '../routes'

// 应聘（页签根页）：人才端原型 data/roadmap/qtrecurit/prototype-talent.html 的落地页。
// 身份、投递资格、能力画像与匹配岗位按原型样例渲染；岗位详情为底部弹层。
// 投递不伪造成功：进入申请表（/apply），预填具体岗位，由申请表提交落库。
function Apply() {
  const [openId, setOpenId] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!openId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId])

  function applyTo(job: MatchedPosition) {
    if (!job.applyable) return
    setOpenId(null)
    navigate(`${ROUTE_PATHS.applyment}?job=${encodeURIComponent(job.title)}`)
  }

  const openJob = openId ? (MATCHED_POSITIONS.find((job) => job.id === openId) ?? null) : null

  return (
    <div className="talentPage">
      <div className="talentIdBar">
        <span className="talentAvatar" aria-hidden="true">
          {PROFILE.initial}
        </span>
        <div>
          <div className="talentName">{PROFILE.name}</div>
          <div className="talentMeta">
            {PROFILE.stage} · 方向：{PROFILE.direction}
          </div>
        </div>
      </div>

      <section className="talentSec">
        <h2 className="talentSecTitle">投递资格</h2>
        <p className="qualBar">
          {ELIGIBILITY.lead}
          {ELIGIBILITY.counts.map((item, index) => (
            <span key={item.text} className={item.tone}>
              {index > 0 && ' · '}
              {item.text}
            </span>
          ))}
          {' · '}
          {ELIGIBILITY.note}
        </p>
      </section>

      <section className="talentSec">
        <h2 className="talentSecTitle">能力画像</h2>
        <div className="capRow">
          <span className="capNum">{CAPABILITY.score}</span>
          <span className="capGap">{CAPABILITY.note}</span>
        </div>
      </section>

      <section className="talentSec">
        <h2 className="talentSecTitle">为你匹配的岗位</h2>
        {MATCHED_POSITIONS.map((job) => (
          <div className="talentJob" key={job.id}>
            <div className="talentJobHead">
              <span className="talentJobTitle">{job.title}</span>
              <span className={`matchTag ${job.match.level}`}>{job.match.label}</span>
            </div>
            <div className="talentJobMeta">{job.meta}</div>
            {job.locked ? (
              <div className="talentWhy lock">{job.locked}</div>
            ) : (
              <div className="talentWhy">
                {job.whyLead}
                {job.why?.map((part) => (
                  <span key={part.text} className={part.tone}>
                    {part.text}
                  </span>
                ))}
              </div>
            )}
            <div className="talentJobActions">
              {job.applyable ? (
                <button
                  type="button"
                  className="talentBtn primary"
                  aria-label={`投递：${job.title}`}
                  onClick={() => applyTo(job)}
                >
                  投递
                </button>
              ) : (
                <button type="button" className="talentBtn disabled" aria-label={`暂不可投：${job.title}`} disabled>
                  暂不可投
                </button>
              )}
              <button
                type="button"
                className="talentBtn ghost"
                aria-label={`${job.applyable ? '详情' : '要求'}：${job.title}`}
                onClick={() => setOpenId(job.id)}
              >
                {job.applyable ? '详情' : '要求'}
              </button>
            </div>
          </div>
        ))}
        <p className="talentMore">
          <Link to={ROUTE_PATHS.mine}>查看我的申请进度 →</Link>
        </p>
      </section>

      {openJob && (
        <div
          className="sheetMask"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpenId(null)
          }}
        >
          <div className="sheetPanel" role="dialog" aria-modal="true" aria-label={`${openJob.title} · 详情`}>
            <h3 className="sheetTitle">{openJob.title} · 详情</h3>
            <div className="talentWhy">{openJob.detail.meta}</div>
            <p className="sheetText">
              {openJob.detail.lines.map((line) => (
                <Fragment key={line.label}>
                  <b>{line.label}</b>：{line.text}
                  <br />
                </Fragment>
              ))}
            </p>
            {openJob.applyable ? (
              <button
                type="button"
                className="talentBtn primary"
                aria-label={`确认投递：${openJob.title}`}
                onClick={() => applyTo(openJob)}
              >
                投递
              </button>
            ) : (
              <button type="button" className="talentBtn disabled" aria-label={`暂不可投：${openJob.title}`} disabled>
                暂不可投
              </button>
            )}
            <button type="button" className="sheetClose" onClick={() => setOpenId(null)}>
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Apply
