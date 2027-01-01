import { Link } from 'react-router-dom'
import { HIRING_FLOW } from '../models/display'
import { ROUTE_PATHS } from '../routes'

// 应聘（页签根页）：四段流程 报名 → 笔试 → 面试 → Offer，加简短说明与开始报名入口
function Apply() {
  return (
    <div className="talentPage">
      <section className="talentSec">
        <h2 className="talentSecTitle">招聘流程</h2>
        <ol className="flowList">
          {HIRING_FLOW.map((step, index) => (
            <li className="flowNode" key={step.name}>
              <div className="stepHead">
                <span className="stepNum">{index + 1}</span>
                <span className="stepName">{step.name}</span>
              </div>
              <p className="stepDetail">{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="talentSec">
        <h2 className="talentSecTitle">从这里开始</h2>
        <p>量潮招聘按报名、笔试、面试、Offer 四段推进，不设其他模式分支。</p>
        <Link to={ROUTE_PATHS.applyment} className="talentBtn primary">
          开始报名
        </Link>
        <p className="talentMore">
          <Link to={ROUTE_PATHS.mine}>查看我的申请进度 →</Link>
        </p>
      </section>
    </div>
  )
}

export default Apply
