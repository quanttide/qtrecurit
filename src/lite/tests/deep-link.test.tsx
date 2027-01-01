import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { openApp } from './support/user'

const TABS = ['应聘', '履历', '设置']

// 用例层：用户会收藏、会被人转发链接、也会手打错地址——这些进来的第一屏必须站得住

describe('深链与错链', () => {
  it('直接打开压入页：正文在、返回在、页签让位；返回落回应聘页', async () => {
    const u = openApp('/process')
    u.seeHeading('具体的考核过程')
    u.see('完成期末考')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })

  it('直接打开评分压入页：正文在、返回在，返回落回应聘页', async () => {
    const u = openApp('/scoring')
    u.seeHeading('评分规则')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })

  it('直接打开履历页签页：页签在、没有返回键', () => {
    const u = openApp('/resume')
    u.seeHeading('我的履历')
    expect(u.tabs()).toEqual(TABS)
    expect(u.hasBack()).toBe(false)
  })

  it('直接打开设置页签页：页签在、没有返回键', () => {
    const u = openApp('/settings')
    u.seeHeading('设置')
    expect(u.tabs()).toEqual(TABS)
    expect(u.hasBack()).toBe(false)
  })

  it('直接打开带岗位的申请表：压入页有返回，具体岗位按参数预填', () => {
    const u = openApp('/apply?job=' + encodeURIComponent('数据工程实习生'))
    u.seeHeading('申请')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    expect((screen.getByLabelText('具体岗位') as HTMLInputElement).value).toBe('数据工程实习生')
  })

  it('我的页仍是压入页：正文在、返回在', () => {
    const u = openApp('/mine')
    u.see('尚未接入')
    u.see('查询凭证')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
  })

  it('转发出去的材料页深链同样拿得到要求全文', () => {
    const u = openApp('/materials')
    u.seeHeading('简历要求')
    u.see('使用与本人对应的字母邮箱')
    u.see('腾讯系协作软件使用经验')
  })

  it('打错地址不白屏，落回应聘页', () => {
    const u = openApp('/no-such-page')
    u.seeHeading('为你匹配的岗位')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })
})
