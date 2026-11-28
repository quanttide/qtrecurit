import type { Section } from '../../src/models/assessment'

// 心态清单。文字源自 site 考核页「从「学生心态」到「乙方心态」」（不改写，只换载体）
const section: Section = {
  name: 'mindset',
  title: '从「学生心态」到「乙方心态」',
  blocks: [
    {
      kind: 'p',
      text: '如果问「老师，我能不能过」，意味着还像学生一样在迎合出题人的想法。真实的市场要看到效果，用户要看到能不能解决问题，这些都是客观的，迎合换不来通过。',
    },
    { kind: 'p', text: '正确的心态是：' },
    {
      kind: 'list',
      ordered: false,
      items: [
        { detail: '「我提交了第二次课题，这次我的改进是 xxx，我对问题的理解是 xxxx」；' },
        { detail: '「我有 xxx 的想法，这个符合量潮以及量潮周围的企业们的需求吗？有什么建议？」；' },
        { detail: '把自己当成一个正在给甲方汇报的专业乙方，而不是一个学生；' },
        { detail: '把我们当成一个普通的甲方，把自己当成一个普通的乙方，双方是平等的契约关系；' },
        { detail: '非正式讨论一样要专业，但是不一定要十分正式。' },
      ],
    },
    {
      kind: 'p',
      text: '如果想要一对一找对应的人员问，可以先在群里提出约时间。向我们调研的提问方法：「你们在 xxxx 现在的工作过程是什么样子的？有什么困难？有什么希望改进的方向？」',
    },
  ],
}
export default section
