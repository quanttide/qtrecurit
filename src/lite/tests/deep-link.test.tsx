import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { openApp } from './support/user'

const TABS = ['应聘', '我的']

// 用例层：用户会收藏、会被人转发链接、也会手打错地址——这些进来的第一屏必须站得住

describe('深链与错链', () => {
  it('直接打开流程帮助页：正文在、返回在、页签让位；返回落回应聘页', async () => {
    const u = openApp('/process')
    u.seeHeading('招聘流程')
    u.see('期末考六条判据')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })

  it('已删除的评分页回落应聘页', () => {
    const u = openApp('/scoring')
    u.seeHeading('招聘流程')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
    expect(u.hasBack()).toBe(false)
  })

  it('直接打开履历页：正文在、有返回键', () => {
    const u = openApp('/resume')
    u.seeHeading('我的履历')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
  })

  it('已删除的设置页回落应聘页', () => {
    const u = openApp('/settings')
    u.seeHeading('招聘流程')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
    expect(u.hasBack()).toBe(false)
  })

  it('直接打开带岗位的申请表：压入页有返回，意向岗位按参数预填', () => {
    const u = openApp('/apply?job=' + encodeURIComponent('数据工程实习生'))
    u.seeHeading('申请')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    expect((screen.getByLabelText('意向岗位') as HTMLInputElement).value).toBe('数据工程实习生')
  })

  it('我的页是页签根页：正文在、无返回、有底部页签', () => {
    const u = openApp('/mine')
    u.see('看我的申请进度')
    u.see('查询凭证')
    expect(u.tabs()).toEqual(TABS)
    expect(u.hasBack()).toBe(false)
  })

  it('已删除的材料页回落应聘页', () => {
    const u = openApp('/materials')
    u.seeHeading('招聘流程')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })

  it('打错地址不白屏，落回应聘页', () => {
    const u = openApp('/no-such-page')
    u.seeHeading('招聘流程')
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(TABS)
  })
})
