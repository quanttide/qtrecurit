import { describe, it, expect } from 'vitest'
import { openApp } from './support/user'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('打开申请页看报名方式与材料要求，再看帮助页与我的', async () => {
    const u = openApp('/')

    // 申请页：报名方式与五节材料要求
    u.seeHeading('报名方式')
    u.see('将报名材料发送至 recurit@quanttide.cn')
    u.seeHeading('邮件')
    u.seeHeading('简历')
    u.seeHeading('自荐信')
    u.seeHeading('工作计划书')
    u.seeHeading('后续')
    expect(u.tabs()).toEqual(['申请', '我的'])
    expect(u.hasBack()).toBe(false)

    // 考核说明通向帮助页：压入页藏页签、露返回
    await u.click('具体的考核过程 →')
    expect(u.url()).toBe('/process')
    u.seeHeading('具体的考核过程')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['申请', '我的'])

    // 我的：档案服务状态卡
    await u.click('我的')
    expect(u.url()).toBe('/mine')
    u.see('尚未接入')
    u.see('接入后可查看：评估记录、信任记录')
    u.see('查询方式：查询凭证')
    expect(u.headings()).toEqual([])
  })
})

// 考核说明四个入口逐个点一遍：点得进、不是空页、回得来。
// 四个入口都是帮助压入页，按微信惯例藏页签、露返回
const ENTRIES = [
  '具体的考核过程 →',
  '评估标准与结果 →',
  '课堂模式考核标准 →',
  '投递材料 →',
]

describe('考核说明入口', () => {
  for (const label of ENTRIES) {
    it(`「${label}」点得进、有正文、回得来`, async () => {
      const u = openApp('/')
      await u.click(label)

      expect(u.url()).not.toBe('/')
      expect(u.headings().length).toBeGreaterThan(0)
      expect(u.tabs()).toEqual([])
      expect(u.hasBack()).toBe(true)

      await u.clickBack()
      expect(u.url()).toBe('/')
      expect(u.tabs()).toEqual(['申请', '我的'])
    })
  }
})
