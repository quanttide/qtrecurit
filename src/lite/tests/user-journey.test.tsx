import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { openApp } from './support/user'

// 用例层：按候选人真实的先后顺序走一遍。每步只断言屏幕上该出现什么、该消失什么，
// 以及页签 / 返回这两个微信式外壳的接缝有没有接对——不看实现，只看用户看到的。

describe('候选人动线', () => {
  it('应聘页看匹配岗位、打开详情、投递，再到履历与设置', async () => {
    const u = openApp('/')

    u.seeHeading('为你匹配的岗位')
    expect(u.tabs()).toEqual(['应聘', '履历', '设置'])
    expect(u.hasBack()).toBe(false)

    // 身份、投递资格与能力画像
    u.see('林同学')
    u.see('实训阶段 · 方向：数据')
    u.see('投递资格')
    u.see('2个可投')
    u.see('1个差条件')
    u.see('能力画像')
    u.see('综合分 · 差23分过线')

    // 匹配岗位卡片：匹配度、理由与差条件
    u.see('匹配 92%')
    u.see('匹配 74%')
    u.see('命中「数据清洗 / 数据蓝图」')
    u.see('还差 71 天')

    // 岗位详情弹层：投递要求、过程、说明
    await u.click('详情：数据工程实习生')
    u.see('数据工程实习生 · 详情')
    u.see('实训证明(满1月)✓ · 方向数据✓ · 交付分≥80✓')
    u.see('组队 → 认领任务 → 交付 → 评审计分 → 满3月发实习证明 → 择优转正式实习。')
    await u.click('关闭')
    u.notSee('数据工程实习生 · 详情')

    // 差条件岗位没有投递入口
    u.see('暂不可投')

    // 投递进入申请表，预填具体岗位；申请表是压入页
    await u.click('投递：数据工程实习生')
    expect(u.url()).toBe('/apply')
    expect((screen.getByLabelText('具体岗位') as HTMLInputElement).value).toBe('数据工程实习生')
    expect(u.tabs()).toEqual([])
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

  it('申请表压入页：选标准模式填写并生成报名邮件', async () => {
    const u = openApp('/apply')

    u.seeHeading('申请')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)

    // 未选模式、没填必填项时给出补全提示
    await u.click('生成邮件')
    u.see('请补全：考核模式、姓名、邮箱')

    // 选模式后展示对应的工作计划书填写项
    await u.select('考核模式', '标准模式')
    u.see('工作计划书')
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
    u.notSee('工作计划书')
  })

  it('切换众包模式与课堂模式时动态字段随之切换', async () => {
    const u = openApp('/apply')
    await u.select('考核模式', '众包模式')
    await u.type(/推广的课程/, '量潮数据分析入门')
    await u.type(/预计有效推荐数量/, '3')
    await u.type(/姓名/, '李四')
    await u.type(/邮箱/, 'lisi@example.com')
    await u.click('生成邮件')
    u.see('众包模式-李四')
    u.see('推广课程：量潮数据分析入门')

    await u.select('考核模式', '课堂模式')
    await u.type(/选择的课程/, '数据可视化')
    await u.type(/交付成果/, '一个可视化作品')
    await u.click('生成邮件')
    u.see('课堂模式-李四')
    u.see('交付成果：一个可视化作品')
  })

  it('复制内容将邮件写入剪贴板', async () => {
    const u = openApp('/apply')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    await u.select('考核模式', '课堂模式')
    await u.type(/姓名/, '王五')
    await u.type(/邮箱/, 'wangwu@example.com')
    await u.type(/选择的课程/, '数据可视化')
    await u.type(/交付成果/, '一个可视化作品')
    await u.click('生成邮件')
    await u.click('复制内容')
    await waitFor(() => expect(writeText).toHaveBeenCalled())
    u.see('✓ 已复制')
  })
})

// 帮助页仍可直接深链打开：正文在、返回回应聘页
describe('帮助页直开', () => {
  it('考核过程页返回应聘页', async () => {
    const u = openApp('/process')
    u.seeHeading('具体的考核过程')
    expect(u.tabs()).toEqual([])
    expect(u.hasBack()).toBe(true)
    await u.clickBack()
    expect(u.url()).toBe('/')
    expect(u.tabs()).toEqual(['应聘', '履历', '设置'])
  })
})
