import type { Section } from '../../src/models/assessment'

// 评估标准与结果。文字源自 site 考核页「评估标准与结果」（不改写，只换载体）
const section: Section = {
  name: 'evaluation',
  title: '评估标准与结果',
  blocks: [
    {
      kind: 'p',
      text: '评估的核心是你在考核全程的协作表现，交付只是次要的参考。我们会从这些维度观察你：',
    },
    {
      kind: 'list',
      ordered: false,
      items: [
        { name: '主动性', detail: '是否主动推进课题，主动获取信息与支持；' },
        { name: '交付质量', detail: '成果能否搞定客户、拿下订单、拿到好评、按时交付；' },
        { name: '沟通专业性', detail: '群聊与汇报中是否以专业乙方的姿态沟通；' },
        { name: '同伴评价', detail: '与其他候选人的协作程度，以及其他候选人的评价。' },
      ],
    },
    {
      kind: 'p',
      text: '评估通过后进入招聘入职环节，你将获得标准化推荐信；实习期满一个月发放实训证明，满三个月发放实习证明。即使未能通过，只要是我们认可的工作成果，也会以标准化推荐信认证。录取会根据空缺人数和候选人质量择优进行；暂时没有合适的位置时，课堂（包括实训）会作为保底——你仍然留在量潮的成长路径上，后续再争取机会。',
    },
  ],
}
export default section
