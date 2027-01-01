import type { Section } from '../../src/models/assessment'

// 考核过程五步。文字源自 site 考核页「具体的考核过程」（不改写，只换载体）
const section: Section = {
  name: 'process',
  title: '具体的考核过程',
  blocks: [
    {
      kind: 'p',
      text: '整个考核围绕上面这道题目展开：在 lite 提交申请表后，按报名 → 笔试 → 面试 → Offer 四段推进，考核最长不超过一个月。',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        {
          name: '了解动态',
          detail:
            '进群后，阅读我们开源的海量信息（代码、文档、手册），关注群内同步的实时进展，看清数据、课堂、云、咨询四个方向各自的真实需求与最新进展。',
        },
        {
          name: '报名生产实习课程',
          detail: '在量潮课堂报名生产实习课程，课程全部通过 class.quanttide.com 访问。',
        },
        {
          name: '完成期末考',
          detail:
            '期末考是「微型创业」，按提案、中期、交付、复盘四步完成，四周内做成并让客户真的用上。',
        },
        {
          name: '申请面试',
          detail: '期末考通过是申请面试的前置条件，通过后提交面试申请。',
        },
        {
          name: '试用观察',
          detail: '面试通过后进入试用观察。',
        },
      ],
    },
  ],
}
export default section
