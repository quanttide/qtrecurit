import { useRef, useState } from 'react'
import {
  describeError,
  submitApplication,
  type ApplicationPayload,
  type ApplicationSubmission,
  type WorkPlanPayload,
} from '../services/applications'

// 申请页：填信息与工作计划书，提交落库并回显申请编号与查询凭证；
// 生成报名邮件保留为次要入口（只能邮件提交时用）。
// 规则说明在 site，不在 Lite 重复；本页只保留字段标签、必要占位与校验提示

const DIRECTIONS = ['量潮数据', '量潮课堂', '量潮云', '量潮咨询'] as const
const MODE = '生产实习期末考'

interface FormState {
  name: string
  email: string
  school: string
  itype: string
  jtype: string
  job: string
  stdDirs: string[]
  stdWhat: string
  stdHow: string
  stdSup: string
  stdSplit: string
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  school: '',
  itype: '实习',
  jtype: '技术类',
  job: '',
  stdDirs: [],
  stdWhat: '',
  stdHow: '',
  stdSup: '不需要，独立完成',
  stdSplit: '',
}

// 应聘页「投递」带岗位过来：/apply?job=…，作为「具体岗位」的初值
function jobFromQuery(): string {
  const search = typeof window === 'undefined' ? '' : window.location.search
  return (new URLSearchParams(search).get('job') ?? '').trim()
}

function Applyment() {
  const [form, setForm] = useState<FormState>(() => ({ ...INITIAL_FORM, job: jobFromQuery(), stdDirs: [] }))
  const [missing, setMissing] = useState<string[]>([])
  const [generated, setGenerated] = useState<{ subject: string; body: string } | null>(null)
  const [okMessage, setOkMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submission, setSubmission] = useState<ApplicationSubmission | null>(null)
  const outRef = useRef<HTMLDivElement>(null)

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const toggleDirection = (direction: string) => {
    setForm((prev) => ({
      ...prev,
      stdDirs: prev.stdDirs.includes(direction)
        ? prev.stdDirs.filter((item) => item !== direction)
        : [...prev.stdDirs, direction],
    }))
  }

  const v = (value: string) => value.trim()

  function validate(): string[] {
    const errors: string[] = []
    if (!v(form.name)) errors.push('姓名')
    if (!v(form.email)) errors.push('邮箱')
    if (!v(form.stdWhat)) errors.push('想做什么')
    return errors
  }

  function buildPayload(): ApplicationPayload {
    const workPlan: WorkPlanPayload = {
      directions: form.stdDirs,
      task: v(form.stdWhat),
      approach: v(form.stdHow),
      support: v(form.stdSup),
      split: v(form.stdSplit),
    }
    return {
      mode: MODE,
      name: v(form.name),
      email: v(form.email),
      school: v(form.school),
      internship_type: v(form.itype) || '实习',
      job_type: v(form.jtype),
      job_title: v(form.job),
      work_plan: workPlan,
    }
  }

  async function submit() {
    const errors = validate()
    if (errors.length > 0) {
      setMissing(errors)
      setGenerated(null)
      setOkMessage('')
      setSubmitError('')
      return
    }
    setMissing([])
    setSubmitError('')
    setSubmitting(true)
    try {
      const result = await submitApplication(buildPayload())
      setSubmission(result)
      setGenerated(null)
      setOkMessage('')
    } catch (error) {
      setSubmission(null)
      setSubmitError(describeError(error))
    } finally {
      setSubmitting(false)
    }
  }

  function generate() {
    const errors = validate()
    if (errors.length > 0) {
      setMissing(errors)
      setGenerated(null)
      setOkMessage('')
      return
    }
    setMissing([])

    const name = v(form.name)
    const email = v(form.email)
    const itype = v(form.itype) || '实习'
    const jtype = v(form.jtype)
    const job = v(form.job)
    const subject = `${MODE}-${name}`
    const dirs = form.stdDirs.length > 0 ? form.stdDirs.join('、') : '众包推广'

    let body = `收件人：recurit@quanttide.cn\n标题：${subject}\n\n`
    body += `姓名：${name}\n邮箱：${email}\n学校/单位：${v(form.school) || '—'}\n`
    body += `意向实习类型：${itype}\n意向职务类型：${jtype}${job ? `（${job}）` : ''}\n`
    body += `考核模式：${MODE}\n\n—— 工作计划书 ——\n`
    body += `方向：${dirs}\n想做什么：${v(form.stdWhat)}\n打算怎么做：${v(form.stdHow) || '—'}\n`
    body += `量潮支持：${v(form.stdSup)}\n分成安排：${v(form.stdSplit) || '—'}\n`
    body += `\n（课题方案另发 hr@quanttide.com，与报名邮件同渠道；可申请1次、最多迭代3次）`
    body += `\n\n附件：简历、自荐信、工作计划书 各一份\n`
    body += `自荐信需说明：意向实习类型与职务类型、对 AI 原生组织的理解（AI 为默认协作方式；人定方向/定义问题/验收，AI 生成执行放大；文档仓库为事实源）、自己的角色与交付责任。`

    setGenerated({ subject, body })
    setOkMessage('✓ 已生成，发至 recurit@quanttide.cn')
    outRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }

  async function copyMail() {
    if (!generated) {
      window.alert('请先生成邮件')
      return
    }
    const text = `标题：${generated.subject}\n${generated.body}`
    try {
      await navigator.clipboard.writeText(text)
      setOkMessage('✓ 已复制')
    } catch {
      setOkMessage('复制失败，请手动复制')
    }
  }

  function resetAll() {
    setForm({ ...INITIAL_FORM, stdDirs: [] })
    setMissing([])
    setGenerated(null)
    setOkMessage('')
    setSubmitError('')
    setSubmission(null)
  }

  return (
    <form
      className="applyPage"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <h2 className="applyTitle">申请</h2>

      <section className="card">
        <div className="row">
          <div>
            <label htmlFor="apply-name">
              姓名 <span className="req">*</span>
            </label>
            <input
              id="apply-name"
              placeholder="张三"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="apply-email">
              邮箱 <span className="req">*</span>
            </label>
            <input
              id="apply-email"
              placeholder="字母邮箱"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
            />
          </div>
        </div>
        <div className="row">
          <div>
            <label htmlFor="apply-school">学校 / 单位</label>
            <input
              id="apply-school"
              value={form.school}
              onChange={(event) => setField('school', event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="apply-itype">意向实习类型</label>
            <select
              id="apply-itype"
              value={form.itype}
              onChange={(event) => setField('itype', event.target.value)}
            >
              <option value="实习">实习</option>
            </select>
          </div>
        </div>
        <div className="row">
          <div>
            <label htmlFor="apply-jtype">意向职务类型</label>
            <select
              id="apply-jtype"
              value={form.jtype}
              onChange={(event) => setField('jtype', event.target.value)}
            >
              <option>技术类</option>
              <option>产品类</option>
              <option>市场类</option>
              <option>职能类</option>
              <option>管理类</option>
            </select>
          </div>
          <div>
            <label htmlFor="apply-job">具体岗位</label>
            <input
              id="apply-job"
              value={form.job}
              onChange={(event) => setField('job', event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="cardHead">考核模式</div>
        <p>{MODE}</p>
      </section>

      <section className="card">
        <div className="cardHead">工作计划书</div>
        <label>方向（默认众包推广）</label>
        <div className="chips">
          {DIRECTIONS.map((direction) => (
            <button
              type="button"
              key={direction}
              className={`chip${form.stdDirs.includes(direction) ? ' on' : ''}`}
              aria-pressed={form.stdDirs.includes(direction)}
              onClick={() => toggleDirection(direction)}
            >
              {direction}
            </button>
          ))}
        </div>
        <label htmlFor="apply-std-what">
          想做什么（客户与需求） <span className="req">*</span>
        </label>
        <textarea
          id="apply-std-what"
          value={form.stdWhat}
          onChange={(event) => setField('stdWhat', event.target.value)}
        />
        <label htmlFor="apply-std-how">打算怎么做</label>
        <textarea
          id="apply-std-how"
          value={form.stdHow}
          onChange={(event) => setField('stdHow', event.target.value)}
        />
        <div className="row">
          <div>
            <label htmlFor="apply-std-sup">需要量潮支持</label>
            <select
              id="apply-std-sup"
              value={form.stdSup}
              onChange={(event) => setField('stdSup', event.target.value)}
            >
              <option>不需要，独立完成</option>
              <option>需要，按约定分成</option>
            </select>
          </div>
          <div>
            <label htmlFor="apply-std-split">分成</label>
            <input
              id="apply-std-split"
              value={form.stdSplit}
              onChange={(event) => setField('stdSplit', event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="btns">
          <button type="submit" className="b1" disabled={submitting}>
            {submitting ? '提交中…' : '提交申请'}
          </button>
          <button type="button" className="b3" onClick={resetAll}>
            重置
          </button>
        </div>
        {missing.length > 0 && (
          <p className="miss" role="alert">
            请补全：{missing.join('、')}
          </p>
        )}
        {submitError && (
          <p className="miss" role="alert">
            {submitError}
          </p>
        )}
      </section>

      {submission && (
        <section className="out result" aria-live="polite">
          <h3>你的申请已提交</h3>
          <p>
            申请编号：<code>{submission.id}</code>
          </p>
          <p>
            查询凭证：<code>{submission.token}</code>
          </p>
          <p className="resultHint">把凭证存好，以后凭它看进度</p>
        </section>
      )}

      <section className="card">
        <div className="cardHead">只能邮件提交时用：生成报名邮件</div>
        <div className="btns">
          <button type="button" className="b2" onClick={generate}>
            生成邮件
          </button>
          <button type="button" className="b3" onClick={() => void copyMail()}>
            复制内容
          </button>
        </div>
        {okMessage && <p className="ok">{okMessage}</p>}
      </section>

      {generated && (
        <section className="out" ref={outRef}>
          <h3>邮件标题</h3>
          <pre>{generated.subject}</pre>
          <h3 className="outTo">收件人：recurit@quanttide.cn</h3>
          <pre>{generated.body}</pre>
        </section>
      )}
    </form>
  )
}

export default Applyment
