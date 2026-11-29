import type { Section } from '../../src/models/assessment'

// 课堂模式考核标准五步。文字源自 site 考核页「课堂模式考核标准」（不改写，只换载体）
const section: Section = {
  name: 'teaching',
  title: '课堂模式考核标准',
  blocks: [
    {
      kind: 'p',
      text: '课堂模式由量潮实训基地组织，题目是标准模式的青春版——结构相同，只降难度。',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        { name: '选课', detail: '任选量潮课堂的一门课程，课程全部通过 class.quanttide.com 访问。' },
        { name: '学习', detail: '完成该课程的全部学习内容。' },
        {
          name: '交付',
          detail:
            '提交学习成果，成果必须包含自己的创造——复现课程示例不计。成果通过 hr 邮箱（hr@quanttide.com）提交，与投递同一渠道。',
        },
        { name: '审议', detail: '成果经实训基地代表大会审议一致通过，即为通过。' },
        { name: '不通过', detail: '淘汰到学员，进入量潮课堂继续学习。' },
      ],
    },
  ],
}
export default section
