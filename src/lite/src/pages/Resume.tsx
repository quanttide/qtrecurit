import { ACHIEVEMENTS, STAGE_LABELS } from '../models/talent'

// 履历（页签根页）：原型里的成果时间线——阶段标签（学习/实习/工作成果）、公开或私密，
// 时间线节点按阶段着色。数据当前为原型样例，接通后再换数据来源。
function Resume() {
  return (
    <div className="talentPage">
      <section className="talentSec">
        <h2 className="talentSecTitle">我的履历</h2>
        <ol className="resumeTimeline">
          {ACHIEVEMENTS.map((item) => (
            <li className={`resumeItem ${item.stage}`} key={item.id}>
              <div className="resumeCard">
                <div className="resumeHead">
                  <span className="resumeTitle">{item.title}</span>
                  <span className={`resumeStage ${item.stage}`}>{STAGE_LABELS[item.stage]}</span>
                  <span className={`resumeVis ${item.visibility}`}>
                    {item.visibility === 'pub' ? '公开' : '私密'}
                  </span>
                </div>
                <div className="resumeDetail">{item.detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

export default Resume
