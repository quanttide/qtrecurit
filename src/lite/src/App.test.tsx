import { describe, it, expect } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from './App'

// 冒烟：页签三页、压入页必须渲染出内容。锁屏（坏 import、渲染期崩溃、内容定位失败）会在这里失败
describe('页面渲染冒烟', () => {
  const routes = [
    { path: '/', text: '为你匹配的岗位' },
    { path: '/', text: '投递资格' },
    { path: '/', text: '能力画像' },
    { path: '/resume', text: '我的履历' },
    { path: '/resume', text: '工作成果' },
    { path: '/settings', text: '允许雇主查看公开履历' },
    { path: '/apply', text: '考核模式' },
    { path: '/apply', text: '意向职务类型' },
    { path: '/apply', text: '提交申请' },
    { path: '/process', text: '「微型创业」式考核' },
    { path: '/process', text: '具体的考核过程' },
    { path: '/process', text: '了解动态' },
    { path: '/scoring', text: '评估标准与结果' },
    { path: '/scoring', text: '评分规则' },
    { path: '/scoring', text: /客户验收（客户原话）是硬闸门/ },
    { path: '/teaching', text: '笔试：生产实习课程期末考' },
    { path: '/teaching', text: /四周内做成并让客户真的用上/ },
    { path: '/materials', text: '简历要求' },
    { path: '/materials', text: '求职信要求' },
    { path: '/mine', text: /尚未接入/ },
  ]

  for (const { path, text } of routes) {
    it(`渲染 ${path}（${text}）`, async () => {
      window.history.pushState({}, '', path)
      render(<App />)
      await act(async () => {})
      expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    })
  }

  it('顶栏标题与底部三页签', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    await act(async () => {})
    expect(screen.getByRole('heading', { name: '量潮招聘' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '主导航' })
    expect(nav).toBeInTheDocument()
    // 页签为应聘、履历、设置三个
    expect(within(nav).getAllByRole('link')).toHaveLength(3)
    for (const label of ['应聘', '履历', '设置']) {
      expect(within(nav).getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  for (const path of ['/apply', '/mine', '/process', '/scoring', '/teaching', '/materials']) {
    it(`压入页 ${path} 隐藏底部导航`, () => {
      window.history.pushState({}, '', path)
      render(<App />)
      expect(screen.queryByRole('navigation', { name: '主导航' })).toBeNull()
    })
  }

  it('未知路径回应聘页', async () => {
    window.history.pushState({}, '', '/whatever')
    render(<App />)
    await act(async () => {})
    expect(screen.getAllByText('为你匹配的岗位').length).toBeGreaterThan(0)
  })
})
