import type { Section } from '../../src/models/assessment'

// 评分规则。文字源自 site 考核页「评分规则」（不改写，只换载体）
const section: Section = {
  name: 'scoring',
  title: '评分规则',
  blocks: [
    {
      kind: 'p',
      text: '期末考按课程六条验收标准逐条判定，客户验收（客户原话）是硬闸门；面试按四维度分档；两项都过再由代表大会与创始人审议一致通过。',
    },
  ],
}
export default section
