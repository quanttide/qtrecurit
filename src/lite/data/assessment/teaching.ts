import type { Section } from '../../src/models/assessment'

// 课堂模式考核标准五步。文字源自 site 考核页「课堂模式考核标准」（不改写，只换载体）
const section: Section = {
  name: 'teaching',
  title: '课堂模式考核标准',
  blocks: [
    {
      kind: 'p',
      text: '课堂模式由量潮实训基地组织，任选一个课程，完成一个完整的作品，即可有机会选拔为班委。',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        { name: '选课', detail: '任选量潮课堂的一个课程，课程全部通过 class.quanttide.com 访问。' },
        { name: '作品', detail: '完成一个完整的作品，作品必须包含自己的创造——复现课程示例不计。' },
        {
          name: '提交',
          detail: '作品通过 recurit@quanttide.cn 提交，与报名同一渠道。',
        },
        { name: '选拔', detail: '作品经对应班级的代表大会审议，通过后有机会选拔为班委；选拔为班委者，带领班上其他人一起学习。' },
        { name: '未选拔', detail: '未选拔为班委的，进入量潮课堂继续学习。' },
      ],
    },
  ],
}
export default section
