import { describe, it, expect, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { openApp } from './support/user'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('选标准模式填写并生成报名邮件，再去看我的', async () => {
    const u = openApp('/')

    u.seeHeading('量潮招聘 · 考核模式选择')
    u.see('三级漏斗')
    expect(u.tabs()).toEqual(['申请', '我的'])
    expect(u.hasBack()).toBe(false)

    // 未选模式、没填必填项时给出补全提示
    await u.click('生成邮件')
    u.see('请补全：选择考核模式、姓名、邮箱')

    // 选模式后展示对应的工作计划书填写项
    await u.click(/标准模式/)
    u.see('标准模式 · 课题方案')
    await u.type(/姓名/, '张三')
    await u.type(/邮箱/, 'zhangsan@example.com')
    await u.click('量潮数据')
    await u.type(/想做什么/, '完成客户数据分析任务')
    await u.type(/打算怎么做/, '两周内交付报表')

    await u.click('生成邮件')
    u.see('✓ 已生成，发至 recurit@quanttide.cn')
    u.see('标准模式-张三')
    u.see('收件人：recurit@quanttide.cn')
    u.see('方向：量潮数据')
    u.see('想做什么：完成客户数据分析任务')

    // 重置清空表单与生成结果
    await u.click('重置')
    u.notSee('标准模式-张三')
    u.see('↑ 先在第 1 步选择一种考核模式')

    // 我的：档案服务状态卡
    await u.click('我的')
    expect(u.url()).toBe('/mine')
    u.see('尚未接入')
    u.see('接入后可查看：评估记录、信任记录')
    u.see('查询方式：查询凭证')
    expect(u.headings()).toEqual([])
  })

  it('切换众包模式与课堂模式时动态字段随之切换', async () => {
    const u = openApp('/')
    await u.click(/众包模式/)
    u.see('众包模式 · 推广计划')
    await u.type(/推广的课程/, '量潮数据分析入门')
    await u.type(/预计有效推荐数量/, '3')
    await u.type(/姓名/, '李四')
    await u.type(/邮箱/, 'lisi@example.com')
    await u.click('生成邮件')
    u.see('众包模式-李四')
    u.see('推广课程：量潮数据分析入门')

    await u.click(/课堂模式/)
    u.see('课堂模式 · 学习计划')
    await u.type(/选择的课程/, '数据可视化')
    await u.type(/交付成果/, '一个可视化作品')
    await u.click('生成邮件')
    u.see('课堂模式-李四')
    u.see('交付成果：一个可视化作品')
  })

  it('复制内容将邮件写入剪贴板', async () => {
    const u = openApp('/')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    await u.click(/课堂模式/)
    await u.type(/姓名/, '王五')
    await u.type(/邮箱/, 'wangwu@example.com')
    await u.type(/选择的课程/, '数据可视化')
    await u.type(/交付成果/, '一个可视化作品')
    await u.click('生成邮件')
    await u.click('复制内容')
    await waitFor(() => expect(writeText).toHaveBeenCalled())
    await waitFor(() => u.see('✓ 已复制，去邮箱粘贴发送'))
  })
})

// 帮助页仍可直接深链打开：正文在、返回回申请页
describe('帮助页直开', () => {
  it('考核过程页返回申请页', async () => {
    const u = openApp('/process')
    u.seeHeading('具体的考核过程')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['申请', '我的'])
  })
})
