import type { Section } from '../../src/models/assessment'

// 评分规则四项：前三项分档评定，第四项为必须通过的闸门（gate），不设档位
// 文字源自 site 考核页「评分规则」（不改写，只换载体）
const section: Section = {
  name: 'scoring',
  title: '评分规则',
  blocks: [
    {
      kind: 'p',
      text: '考核成果按以下四项处理：前三项分档评定，第四项为必须通过的闸门，不设档位。',
    },
    {
      kind: 'list',
      ordered: true,
      items: [
        {
          name: '客户支付金额',
          detail: '未支付报酬的，为最低标准；支付报酬的，按 1 元、10 元、100 元及以上的顺序逐档评定。',
        },
        {
          name: '复盘质量',
          detail:
            '全过程记录完整的，为最低标准；超出最低标准的，按其对量潮体系的启发程度逐档评定。',
        },
        {
          name: '协作过程',
          detail: '通过官方飞书群进行沟通的，为最低标准；主动与我们谈判并形成新决议的，予以加分。',
        },
        {
          name: '审议结果',
          detail:
            '前三项评定完成后，成果须经实训基地代表大会、公司代表大会、联盟代表大会及创始人等审议，并取得一致通过；未获一致通过的，考核不通过。',
          gate: true,
        },
      ],
    },
  ],
}
export default section
