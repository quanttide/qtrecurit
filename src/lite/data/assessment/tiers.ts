import type { Section } from '../../src/models/assessment'

// 四级漏斗。文字源自 site 考核页「四级漏斗」（不改写，只换载体）
const section: Section = {
  name: 'tiers',
  title: '四级漏斗',
  blocks: [
    { kind: 'p', text: '我们的选拔分四级：标准模式、众包模式、课堂模式、学员。上一级不过，淘汰到下一级。' },
    {
      kind: 'tiers',
      tiers: [
        {
          name: '标准模式',
          owner: '量潮科技',
          description:
            '扮演量潮的合作伙伴 OPC，数据、课堂、云、咨询四个方向选其一，完成一次客户付费任务并收获客户好评；经实训基地、公司、联盟三级代表大会与创始人审议一致通过。',
        },
        {
          name: '众包模式',
          owner: '量潮科技 / 量潮实训基地',
          description:
            '为量潮课堂班课做推广，按客户初次购买实际支付的课程费用的 10% 计提提成，累计满 100 元后以现金结算。推广人可以是公司成员、实训基地成员、招聘渠道人员、众包人员与课堂成员。',
        },
        {
          name: '课堂模式',
          owner: '量潮实训基地',
          description:
            '任选量潮课堂的一门课学习并交付成果，成果要有自己的创造；经实训基地代表大会审议一致通过。',
        },
        {
          name: '学员',
          owner: '量潮课堂',
          description:
            '在量潮课堂学习。自己能学会即免费，需要我们花时间教、要课时的才是付费学员。',
        },
      ],
    },
  ],
}
export default section
