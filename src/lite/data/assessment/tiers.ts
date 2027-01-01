import type { Section } from '../../src/models/assessment'

// 一条路径。文字源自 site 考核页「一条路径」（不改写，只换载体）
const section: Section = {
  name: 'tiers',
  title: '一条路径',
  blocks: [
    {
      kind: 'p',
      text: '选拔只有一条路径：先在量潮课堂完成生产实习课程的期末考，再申请面试，通过后进入试用。',
    },
    {
      kind: 'path',
      stages: [
        { name: '笔试', description: '先在量潮课堂完成生产实习课程的期末考' },
        { name: '面试', description: '再申请面试' },
        { name: '试用', description: '通过后进入试用' },
      ],
    },
  ],
}
export default section
