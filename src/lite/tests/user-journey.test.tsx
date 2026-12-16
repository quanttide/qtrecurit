import { describe, it, expect } from 'vitest'
import { openApp } from './support/user'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('从三级漏斗一路走到我的档案', async () => {
    const u = openApp('/')

    // 第一眼：这是什么、我在哪一级
    u.seeHeading('以真实创业环境为中心的招聘考核机制')
    u.seeHeading('三级漏斗')
    u.see('上一级不过，淘汰到下一级')
    expect(u.tabs()).toEqual(['考核', '我的'])
    expect(u.hasBack()).toBe(false)
    expect(u.headings().length).toBe(5)

    // 从漏斗进考核过程：五步到手，页签让位给返回
    await u.click('具体的考核过程 →')
    expect(u.url()).toBe('/process')
    u.seeHeading('具体的考核过程')
    u.see('了解动态')
    u.see('甲方评估')
    u.see('考核最长不超过一个月')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    // 返回：回到考核台，页签回来
    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['考核', '我的'])

    // 从考核台进评估标准与结果：评分不单独成页签，是考核流程的压入页
    await u.click('评估标准与结果 →')
    expect(u.url()).toBe('/scoring')
    u.seeHeading('评估标准与结果')
    u.seeHeading('评分规则')
    u.see('同伴评价')
    u.see('未获一致通过的，考核不通过')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    // 回考核台，进投递材料：简历四条 + 求职信三条 + 公众号链接
    await u.clickBack()
    await u.click('简历要求 →')
    expect(u.url()).toBe('/materials')
    u.seeHeading('简历要求')
    u.seeHeading('求职信要求')
    u.see('使用与本人对应的字母邮箱')
    u.see('腾讯系协作软件使用经验')
    expect(u.href('大学生如何制作求职和升学简历？')).toContain('mp.weixin.qq.com')
    expect(u.headings().length).toBe(2)

    // 我的：档案还没接，只有一句空态，不放假数据
    await u.clickBack()
    await u.click('我的')
    expect(u.url()).toBe('/mine')
    u.see('我的档案待接入')
    expect(u.headings()).toEqual([])
  })
})

// 考核台的五个入口逐个点一遍：点得进、不是空页、回得来。
// 评分不单独成页签——五个入口全部是压入页，按微信惯例藏页签、露返回
const ENTRIES = [
  '具体的考核过程 →',
  '评估标准与结果 →',
  '课堂模式考核标准 →',
  '简历要求 →',
  '求职信要求 →',
]

describe('考核台入口', () => {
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
      expect(u.tabs()).toEqual(['考核', '我的'])
    })
  }
})
