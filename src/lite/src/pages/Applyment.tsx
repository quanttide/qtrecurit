import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'

// 申请页（页签根页）：报名方式与材料要求，文字取自《报名方式》（applyment.md），
// 只换载体、不改写；规则说明留在四个帮助页，不占本页主体
const HELP_ENTRIES = [
  { to: ROUTE_PATHS.process, label: '具体的考核过程' },
  { to: ROUTE_PATHS.scoring, label: '评估标准与结果' },
  { to: ROUTE_PATHS.teaching, label: '课堂模式考核标准' },
  { to: ROUTE_PATHS.materials, label: '投递材料' },
] as const

function Applyment() {
  return (
    <>
      <section className="section applyPage">
        <h2>报名方式</h2>
        <p>
          将报名材料发送至 recurit@quanttide.cn，邮件标题为「模式+姓名」，附件包含简历、自荐信与工作计划书。
        </p>

        <div className="applyBlock">
          <h3>邮件</h3>
          <ul>
            <li>收件人：recurit@quanttide.cn；</li>
            <li>
              标题：「模式+姓名」，例如「标准模式-张三」，模式填标准模式、众包模式或课堂模式；
            </li>
            <li>附件：简历、自荐信与工作计划书各一份。</li>
          </ul>
        </div>

        <div className="applyBlock">
          <h3>简历</h3>
          <p>
            简历应简单标准地展示信息，准确真实地描述经历的具体过程和技能的具体水平，不使用花哨的模板。
          </p>
          <ul>
            <li>基本信息：与本人对应的字母邮箱、正式照片；</li>
            <li>教育经历：主要专业课或与意向岗位对口的专业课；</li>
            <li>
              亮点经历：工作或实习的公司与部门、具体职责与成果；项目的目的、方法、个人工作与成果；学生组织或社团核心岗位的活动内容与工作量；
            </li>
            <li>工作技能：技能及水平，附相关证书或证明。</li>
          </ul>
        </div>

        <div className="applyBlock">
          <h3>自荐信</h3>
          <p>
            自荐信应注明意向模式与职务类型（技术类、产品类、市场类、职能类、管理类）或具体岗位，并说明如何理解
            AI 原生组织及自己的角色。
          </p>
          <p>对 AI 原生组织的理解，至少说明：</p>
          <ul>
            <li>组织如何把 AI 作为默认协作方式，而不只是辅助工具；</li>
            <li>人负责什么：判断方向、定义问题、验收结果；</li>
            <li>AI 负责什么：生成、执行与放大产出；</li>
            <li>组织知识如何以文档和仓库为事实源，流程如何围绕 AI 重构。</li>
          </ul>
          <p>自己的角色，至少说明：</p>
          <ul>
            <li>在所选模式与岗位中承担什么判断与交付责任；</li>
            <li>如何与 AI 分工，如何保证产出可验收、可追溯；</li>
            <li>自己的经验、技能与判断力能解决什么问题；</li>
            <li>希望获得什么成长，能为组织贡献什么。</li>
          </ul>
          <p>自荐信应使用自己的语言，不接受 AI 生成的通用模板。</p>
        </div>

        <div className="applyBlock">
          <h3>工作计划书</h3>
          <p>工作计划书说明进入所选模式后打算做什么、怎么做、如何衡量结果。</p>
          <ul>
            <li>
              标准模式：选择数据、课堂、云、咨询中的一个方向，说明客户付费任务、交付方式、是否需要量潮支持与分成安排；
            </li>
            <li>众包模式：说明推广的课程、目标客户、获客渠道与预计有效推荐数量；</li>
            <li>课堂模式：说明选择的课程、打算完成的完整作品与完成时间。</li>
          </ul>
        </div>

        <div className="applyBlock">
          <h3>后续</h3>
          <p>收到回复后，邀请进入飞书交流群，后续考核在群内进行。</p>
          <p>不按要求投递的，我们有权不予回复。</p>
        </div>
      </section>

      <nav className="entryRow" aria-label="考核说明">
        {HELP_ENTRIES.map((entry) => (
          <Link key={entry.label} to={entry.to} className="entryLink">
            {entry.label} →
          </Link>
        ))}
      </nav>
    </>
  )
}

export default Applyment
