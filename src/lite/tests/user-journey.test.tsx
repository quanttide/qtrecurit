import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { openApp } from './support/user'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('应聘页看四段流程并开始报名，再到履历与设置、我的查进度', async () => {
    const u = openApp('/')

    u.seeHeading('招聘流程')
    expect(u.tabs()).toEqual(['应聘', '履历', '设置'])
    expect(u.hasBack()).toBe(false)

    // 四段流程：报名 → 笔试 → 面试 → Offer
    u.see('报名')
    u.see('笔试')
    u.see('面试')
    u.see('Offer')
    u.see('开始报名')

    // 开始报名进入申请表；申请表是压入页
    await u.click('开始报名')
    expect(u.url()).toBe('/apply')
    u.seeHeading('申请')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['应聘', '履历', '设置'])

    // 履历：时间线按阶段标注并区分公开私密
    await u.click('履历')
    expect(u.url()).toBe('/resume')
    u.seeHeading('我的履历')
    u.see('工作成果')
    u.see('实习成果')
    u.see('学习成果')
    u.see('量潮数据·客户看板模块')
    u.see('私密')

    // 设置：连接状态与开关
    await u.click('设置')
    expect(u.url()).toBe('/settings')
    u.seeHeading('设置')
    u.see('学习云数据同步')
    u.see('已连接 ●')
    const notify = screen.getByRole('switch', { name: '投递状态通知' })
    expect(notify.getAttribute('aria-checked')).toBe('false')
    await u.click('投递状态通知')
    expect(notify.getAttribute('aria-checked')).toBe('true')

    // 应聘页的查进度入口通向我的（压入页）
    await u.click('应聘')
    await u.click(/查看我的申请进度/)
    expect(u.url()).toBe('/mine')
    u.see('看我的申请进度')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
  })

  it('申请表压入页：填写工作计划书并生成报名邮件', async () => {
    const u = openApp('/apply')

    u.seeHeading('申请')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    // 没填必填项时给出补全提示
    await u.click('生成邮件')
    u.see('请补全：姓名、邮箱、客户与需求')

    u.see('工作计划书')
    await u.type(/姓名/, '张三')
    await u.type(/邮箱/, 'zhangsan@example.com')
    await u.click('量潮数据')
    await u.type(/客户与需求/, '完成客户数据分析任务')
    await u.type(/打算怎么做/, '两周内交付报表')

    await u.click('生成邮件')
    u.see('✓ 已生成，发至 recurit@quanttide.cn')
    u.see('生产实习期末考-张三')
    u.see('收件人：recurit@quanttide.cn')
    u.see('方向：量潮数据')
    u.see('客户与需求：完成客户数据分析任务')

    // 重置清空表单与生成结果
    await u.click('重置')
    u.notSee('生产实习期末考-张三')
    u.notSee('收件人：recurit@quanttide.cn')
  })

  it('不选方向时默认按众包推广生成邮件', async () => {
    const u = openApp('/apply')
    await u.type(/姓名/, '李四')
    await u.type(/邮箱/, 'lisi@example.com')
    await u.type(/客户与需求/, '推广量潮课堂班课')
    await u.click('生成邮件')
    u.see('生产实习期末考-李四')
    u.see('方向：众包推广')
    u.see('客户与需求：推广量潮课堂班课')
  })

  it('复制内容将邮件写入剪贴板', async () => {
    const u = openApp('/apply')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    await u.type(/姓名/, '王五')
    await u.type(/邮箱/, 'wangwu@example.com')
    await u.type(/客户与需求/, '完成客户交付')
    await u.click('生成邮件')
    await u.click('复制内容')
    await waitFor(() => expect(writeText).toHaveBeenCalled())
    u.see('✓ 已复制')
  })
})

// 帮助页仍可直接深链打开：正文在、返回回应聘页
describe('帮助页直开', () => {
  it('流程帮助页返回应聘页', async () => {
    const u = openApp('/process')
    u.seeHeading('招聘流程')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['应聘', '履历', '设置'])
  })
})
