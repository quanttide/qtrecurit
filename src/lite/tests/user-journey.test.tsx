import { describe, it, expect } from 'vitest'
import { waitFor } from '@testing-library/react'
import { openApp } from './support/user'
import { MOCK_ME_TOKEN } from './setup'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('从未接入接入考核台，按证据缺口看下一步，再看帮助页与我的', async () => {
    const u = openApp('/')

    // 未接入：先看到接入卡，不展示假档案
    u.seeHeading('我的考核')
    u.see('凭查询凭证接入考核系统')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
    expect(u.hasBack()).toBe(false)

    // 输入查询凭证接入：看到目标岗位、考核路径、证据进度与缺口
    await u.type('查询凭证', MOCK_ME_TOKEN)
    await u.click('接入')
    await waitFor(() => u.see('数据工程师'))

    u.see('张三')
    u.see('实训生 · T0-A')
    u.see('标准模式 · 数据')
    u.see('2 / 4')
    u.see('闸门 1 / 1')
    u.see('客户付费任务')
    u.see('★ 闸门')
    u.see('已具备')
    u.see('缺失')
    u.see('命中记录：实训项目交付')
    u.see('补齐：客户好评')
    u.see('问卷分析')
    u.see('责任心问卷')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])

    // 考核路径里的相关说明通向帮助页：压入页藏页签、露返回
    await u.click('考核过程')
    expect(u.url()).toBe('/process')
    u.seeHeading('具体的考核过程')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])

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
      expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
    })
  }
})
