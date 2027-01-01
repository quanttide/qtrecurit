import type { Section } from '../../src/models/assessment'

// 笔试：生产实习课程期末考。文字源自 site 考核页「笔试：生产实习课程期末考」（不改写，只换载体）
const section: Section = {
  name: 'teaching',
  title: '笔试：生产实习课程期末考',
  blocks: [
    {
      kind: 'p',
      text: '期末考是「微型创业」——找一位真实客户，从需求谈到交付，四周内做成并让客户真的用上，按课程六条验收标准逐条判定，任一条不过即不通过，可重考一次。',
    },
    {
      kind: 'p',
      text: '默认题目是众包推广需求：为量潮课堂班课做推广，按客户初次购买实际支付的课程费用的 10% 计提提成，累计满 100 元后以现金结算；也可以自选量潮数据、量潮课堂、量潮云、量潮咨询四个方向里的真实需求。',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        { name: '提案', detail: '说明客户与需求、打算怎么做、需要量潮支持、分成安排。' },
        { name: '中期', detail: '按提案推进，汇报进度与问题。' },
        { name: '交付', detail: '四周内做成并让客户真的用上。' },
        { name: '复盘', detail: '提交工作成果，讲清楚过程和产出。' },
      ],
    },
  ],
}
export default section
