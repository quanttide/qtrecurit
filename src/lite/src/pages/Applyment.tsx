import { useRef, useState, type ReactNode } from 'react'

// 申请页：考核模式选择表单。选模式 → 填基本信息与对应的工作计划书 → 生成报名邮件
// 内容口径来自《报名方式》（applyment.md）与量潮招聘公告

type Mode = '' | '标准模式' | '众包模式' | '课堂模式'

const DIRECTIONS = ['量潮数据', '量潮课堂', '量潮云', '量潮咨询'] as const

const MODES: {
  name: Exclude<Mode, ''>
  tag: string
  desc: ReactNode
  points: string[]
}[] = [
  {
    name: '标准模式',
    tag: '难度最高',
    desc: (
      <>
        对应「正式实习」。扮演 OPC（一人公司），从 <b>数据 / 课堂 / 云 / 咨询</b>{' '}
        四选一，完成一次客户付费任务并收获好评。
      </>
    ),
    points: [
      '审议：公司代表大会 + 联盟代表大会 + 创始人',
      '收益：独立完成全归你，需量潮支持则分成，最长 1 个月',
    ],
  },
  {
    name: '众包模式',
    tag: '中等',
    desc: (
      <>
        为量潮课堂班课做推广，按客户首购实付 <b>10%</b> 提成，累计满 100 元现金结算。
      </>
    ),
    points: ['1 个有效推荐 → 实训基地面试资格', '10 个有效推荐 → 公司面试资格'],
  },
  {
    name: '课堂模式',
    tag: '入门',
    desc: (
      <>
        在量潮课堂 Lite 任选一门标准课，学习并交付成果，<b>成果须含自己的创造</b>
        。表现优异可过渡到正式实习。
      </>
    ),
    points: ['审议：实训基地代表大会', '入口：lite.class.quanttide.com'],
  },
]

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
  crCourse: string
  crCust: string
  crCh: string
  crNum: string
  clCourse: string
  clPlan: string
  clOut: string
  clTime: string
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  school: '',
  itype: '正式实习',
  jtype: '技术类',
  job: '',
  stdDirs: [],
  stdWhat: '',
  stdHow: '',
  stdSup: '不需要，独立完成',
  stdSplit: '',
  crCourse: '',
  crCust: '',
  crCh: '',
  crNum: '',
  clCourse: '',
  clPlan: '',
  clOut: '',
  clTime: '',
}

function Applyment() {
  const [mode, setMode] = useState<Mode>('')
  const [form, setForm] = useState<FormState>({ ...INITIAL_FORM, stdDirs: [] })
  const [missing, setMissing] = useState<string[]>([])
  const [generated, setGenerated] = useState<{ subject: string; body: string } | null>(null)
  const [okMessage, setOkMessage] = useState('')
  const outRef = useRef<HTMLDivElement>(null)

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const pickMode = (next: Mode) => {
    setMode(next)
    setMissing([])
    setGenerated(null)
    setOkMessage('')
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

  function generate() {
    const errors: string[] = []
    if (!mode) errors.push('选择考核模式')
    if (!v(form.name)) errors.push('姓名')
    if (!v(form.email)) errors.push('邮箱')
    if (mode === '标准模式') {
      if (form.stdDirs.length === 0) errors.push('标准模式·方向')
      if (!v(form.stdWhat)) errors.push('想做什么')
    }
    if (mode === '众包模式') {
      if (!v(form.crCourse)) errors.push('推广课程')
      if (!v(form.crNum)) errors.push('预计推荐数')
    }
    if (mode === '课堂模式') {
      if (!v(form.clCourse)) errors.push('选择课程')
      if (!v(form.clOut)) errors.push('交付成果')
    }
    if (errors.length > 0) {
      setMissing(errors)
      setGenerated(null)
      setOkMessage('')
      return
    }
    setMissing([])

    const name = v(form.name)
    const email = v(form.email)
    const itype = v(form.itype) || '正式实习'
    const jtype = v(form.jtype)
    const job = v(form.job)
    const subject = `${mode}-${name}`
    const dirs = form.stdDirs.join('、')

    let body = `收件人：recurit@quanttide.cn\n标题：${subject}\n\n`
    body += `姓名：${name}\n邮箱：${email}\n学校/单位：${v(form.school) || '—'}\n`
    body += `意向实习类型：${itype}\n意向职务类型：${jtype}${job ? `（${job}）` : ''}\n`
    body += `考核模式：${mode}\n\n—— 工作计划书 ——\n`
    if (mode === '标准模式') {
      body += `方向：${dirs}\n想做什么：${v(form.stdWhat)}\n打算怎么做：${v(form.stdHow) || '—'}\n`
      body += `量潮支持：${v(form.stdSup)}\n分成安排：${v(form.stdSplit) || '—'}\n`
      body += `\n（课题方案另发 hr@quanttide.com，与报名邮件同渠道；可申请1次、最多迭代3次）`
    } else if (mode === '众包模式') {
      body += `推广课程：${v(form.crCourse)}\n目标客户：${v(form.crCust) || '—'}\n`
      body += `获客渠道：${v(form.crCh) || '—'}\n预计有效推荐：${v(form.crNum)} 个\n`
    } else if (mode === '课堂模式') {
      body += `选择课程：${v(form.clCourse)}\n学习计划：${v(form.clPlan) || '—'}\n`
      body += `交付成果：${v(form.clOut)}\n完成时间：${v(form.clTime) || '—'}\n`
    }
    body += `\n\n附件：简历、自荐信、工作计划书 各一份\n`
    body += `自荐信需说明：意向模式与职务类型、对 AI 原生组织的理解（AI 为默认协作方式；人定方向/定义问题/验收，AI 生成执行放大；文档仓库为事实源）、自己的角色与交付责任。`

    setGenerated({ subject, body })
    setOkMessage('✓ 已生成，发至 recurit@quanttide.cn')
    outRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }

  async function copyMail() {
    if (!generated) {
      window.alert('请先点「生成邮件」')
      return
    }
    const text = `标题：${generated.subject}\n${generated.body}`
    try {
      await navigator.clipboard.writeText(text)
      setOkMessage('✓ 已复制，去邮箱粘贴发送')
    } catch {
      setOkMessage('复制失败，请手动选择内容复制')
    }
  }

  function resetAll() {
    setMode('')
    setForm({ ...INITIAL_FORM, stdDirs: [] })
    setMissing([])
    setGenerated(null)
    setOkMessage('')
  }

  return (
    <div className="applyPage">
      <header className="applyHeader">
        <h1>量潮招聘 · 考核模式选择</h1>
        <p>三级漏斗：上一级不过，淘汰到下一级 · 难度从高到低</p>
      </header>

      <section className="card">
        <h2>
          <span className="num">i</span>三级漏斗
        </h2>
        <div className="funnel">
          <div className="fStep">
            <b>① 正式考核</b> · 量潮科技正式实习
            <span>
              扮演合作伙伴 OPC，完成一次客户付费任务并获好评 → 三级代表大会与创始人审议
            </span>
          </div>
          <div className="arrow">↓ 不过</div>
          <div className="fStep">
            <b>② 教学实习</b> · 量潮实训基地
            <span>任选量潮课堂一门课，交付含自己创造的成果 → 实训基地代表大会审议</span>
          </div>
          <div className="arrow">↓ 不过</div>
          <div className="fStep">
            <b>③ 学员</b> · 量潮课堂
            <span>自己能学会即免费；需课时教的为付费学员。能搞定/帮搞定客户即可加入</span>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>
          <span className="num">1</span>选择考核模式
        </h2>
        <div className="modes">
          {MODES.map((item) => (
            <button
              type="button"
              key={item.name}
              className={`mode${mode === item.name ? ' on' : ''}`}
              aria-pressed={mode === item.name}
              onClick={() => pickMode(item.name)}
            >
              <span className="t">
                <b>{item.name}</b>
                <span className="tag">{item.tag}</span>
              </span>
              <span className="modeDesc">{item.desc}</span>
              <ul>
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>
          <span className="num">2</span>基本信息
        </h2>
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
              placeholder="与本人对应的字母邮箱"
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
              placeholder="浙江理工大学"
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
              <option value="正式实习">正式实习（能创造商业价值）</option>
              <option value="教学实习">教学实习（职场体验/培养）</option>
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
            <label htmlFor="apply-job">具体岗位（可选）</label>
            <input
              id="apply-job"
              placeholder="如 全栈工程师 / 产品助理"
              value={form.job}
              onChange={(event) => setField('job', event.target.value)}
            />
          </div>
        </div>
        <p className="hint">
          不填实习类型默认按「正式实习」对待。自荐信需体现你对 AI 原生组织及自身角色的理解，不使用 AI 通用模板。
        </p>
      </section>

      <section className="card">
        <h2>
          <span className="num">3</span>工作计划书（按模式）
        </h2>

        {mode === '标准模式' && (
          <div className="dyn show">
            <h3>标准模式 · 课题方案</h3>
            <div className="tip">可申请 1 次，最多迭代 3 次；通过后开始执行。</div>
            <label>
              选择方向 <span className="req">*</span>
            </label>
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
              想做什么（客户付费任务）<span className="req">*</span>
            </label>
            <textarea
              id="apply-std-what"
              placeholder="要完成的付费任务、目标客户"
              value={form.stdWhat}
              onChange={(event) => setField('stdWhat', event.target.value)}
            />
            <label htmlFor="apply-std-how">打算怎么做</label>
            <textarea
              id="apply-std-how"
              placeholder="路径、交付方式、时间节点"
              value={form.stdHow}
              onChange={(event) => setField('stdHow', event.target.value)}
            />
            <div className="row">
              <div>
                <label htmlFor="apply-std-sup">是否需要量潮支持</label>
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
                <label htmlFor="apply-std-split">分成安排</label>
                <input
                  id="apply-std-split"
                  placeholder="如 独立全得 / 协商分成"
                  value={form.stdSplit}
                  onChange={(event) => setField('stdSplit', event.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {mode === '众包模式' && (
          <div className="dyn show">
            <h3>众包模式 · 推广计划</h3>
            <label htmlFor="apply-cr-course">
              推广的课程 <span className="req">*</span>
            </label>
            <input
              id="apply-cr-course"
              placeholder="要推广的量潮课堂课程"
              value={form.crCourse}
              onChange={(event) => setField('crCourse', event.target.value)}
            />
            <label htmlFor="apply-cr-cust">目标客户</label>
            <input
              id="apply-cr-cust"
              placeholder="面向谁"
              value={form.crCust}
              onChange={(event) => setField('crCust', event.target.value)}
            />
            <label htmlFor="apply-cr-ch">获客渠道</label>
            <input
              id="apply-cr-ch"
              placeholder="社群 / 内容平台 / 人脉等"
              value={form.crCh}
              onChange={(event) => setField('crCh', event.target.value)}
            />
            <label htmlFor="apply-cr-num">
              预计有效推荐数量 <span className="req">*</span>
            </label>
            <input
              id="apply-cr-num"
              placeholder="如 3（≥1 得基地面试，≥10 得公司面试）"
              value={form.crNum}
              onChange={(event) => setField('crNum', event.target.value)}
            />
          </div>
        )}

        {mode === '课堂模式' && (
          <div className="dyn show">
            <h3>课堂模式 · 学习计划</h3>
            <div className="tip">成果必须包含自己的创造。Lite：lite.class.quanttide.com</div>
            <label htmlFor="apply-cl-course">
              选择的课程 <span className="req">*</span>
            </label>
            <input
              id="apply-cl-course"
              placeholder="Lite 标准课程名"
              value={form.clCourse}
              onChange={(event) => setField('clCourse', event.target.value)}
            />
            <label htmlFor="apply-cl-plan">学习计划</label>
            <textarea
              id="apply-cl-plan"
              placeholder="节奏、每周产出"
              value={form.clPlan}
              onChange={(event) => setField('clPlan', event.target.value)}
            />
            <label htmlFor="apply-cl-out">
              交付成果（含自己的创造）<span className="req">*</span>
            </label>
            <textarea
              id="apply-cl-out"
              placeholder="要交付什么、创造点在哪"
              value={form.clOut}
              onChange={(event) => setField('clOut', event.target.value)}
            />
            <label htmlFor="apply-cl-time">完成时间</label>
            <input
              id="apply-cl-time"
              placeholder="如 4 周内"
              value={form.clTime}
              onChange={(event) => setField('clTime', event.target.value)}
            />
          </div>
        )}

        {!mode && (
          <div className="dyn show">
            <p className="dynEmpty">
              ↑ 先在第 1 步选择一种考核模式，这里会显示对应的填写项。
            </p>
          </div>
        )}
      </section>

      <section className="card">
        <h2>
          <span className="num">4</span>生成报名邮件
        </h2>
        <div className="btns">
          <button type="button" className="b1" onClick={generate}>
            生成邮件
          </button>
          <button type="button" className="b2" onClick={() => void copyMail()}>
            复制内容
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
        {okMessage && <p className="ok">{okMessage}</p>}
      </section>

      {generated && (
        <section className="out" ref={outRef}>
          <h3>邮件标题</h3>
          <pre>{generated.subject}</pre>
          <h3 className="outTo">收件人：recurit@quanttide.cn（考核课题另发 hr@quanttide.com）</h3>
          <pre>{generated.body}</pre>
        </section>
      )}

      <p className="foot">
        来源：recurit.quanttide.com 考核说明与量潮招聘公告
        <br />
        投递要求：标题「模式+姓名」，附件含简历、自荐信、工作计划书各一份
      </p>
    </div>
  )
}

export default Applyment
