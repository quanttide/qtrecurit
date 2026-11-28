import type { Section } from '../../src/models/assessment'

// 求职信要求。文字源自 site 报名页「求职信要求」（不改写，只换载体）
const section: Section = {
  name: 'cover-letter',
  title: '求职信要求',
  blocks: [
    {
      kind: 'p',
      text: '您的求职信中应注明意向的一个或多个职务类型（技术类、产品类、市场类、职能类、管理类）或具体岗位，并围绕以下方面阐述：',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        { detail: '您在目标应聘岗位的工作经验或参与项目经验；' },
        { detail: '腾讯系协作软件使用经验（腾讯文档、企业微信、腾讯会议等）；' },
        {
          detail:
            '从您的目标岗位角度谈谈 AI 工具辅助工作的经验和心得，对企业数据服务市场、科研数据服务市场、云服务市场的认识，对类似企业的看法。',
        },
      ],
    },
  ],
}
export default section
