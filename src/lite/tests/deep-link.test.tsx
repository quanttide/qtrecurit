import { describe, it, expect } from 'vitest'
import { openApp } from './support/user'

// 用例层：用户会收藏、会被人转发链接、也会手打错地址——这些进来的第一屏必须站得住

describe('深链与错链', () => {
  it('直接打开压入页：正文在、返回在、页签让位；返回落回考核台', async () => {
    const u = openApp('/process')
    u.seeHeading('具体的考核过程')
    u.see('选定方向')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
  })

  it('直接打开评分压入页：正文在、返回在，返回落回考核台', async () => {
    const u = openApp('/scoring')
    u.seeHeading('评分规则')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
  })

  it('直接打开我的页签页：页签在、没有返回键', () => {
    const u = openApp('/mine')
    u.see('尚未接入')
    u.see('查询凭证')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
    expect(u.hasBack()).toBe(false)
  })

  it('转发出去的材料页深链同样拿得到要求全文', () => {
    const u = openApp('/materials')
    u.seeHeading('简历要求')
    u.see('使用与本人对应的字母邮箱')
    u.see('腾讯系协作软件使用经验')
  })

  it('打错地址不白屏，落回考核台', () => {
    const u = openApp('/no-such-page')
    u.seeHeading('以真实创业环境为中心的招聘考核机制')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
  })
})
