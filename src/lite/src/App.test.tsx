import { describe, it, expect } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from './App'

// 冒烟：两页签与压入页必须渲染出内容；已删除的路由回落应聘页。锁屏会在这里失败
describe('页面渲染冒烟', () => {
  const routes = [
    { path: '/', text: '招聘流程' },
    { path: '/', text: '报名' },
    { path: '/', text: '笔试' },
    { path: '/', text: '面试' },
    { path: '/', text: 'Offer' },
    { path: '/', text: '开始报名' },
    { path: '/apply', text: '工作计划书' },
    { path: '/apply', text: '客户与需求' },
    { path: '/apply', text: '意向岗位' },
    { path: '/apply', text: '提交申请' },
    { path: '/process', text: '招聘流程' },
    { path: '/process', text: '期末考六条判据' },
    { path: '/process', text: '面试四维度' },
    { path: '/resume', text: '我的履历' },
    { path: '/mine', text: '看我的申请进度' },
    { path: '/mine', text: /还没有查询数据/ },
    { path: '/settings', text: '招聘流程' },
    { path: '/scoring', text: '招聘流程' },
    { path: '/teaching', text: '招聘流程' },
    { path: '/materials', text: '招聘流程' },
  ]

  for (const { path, text } of routes) {
    it(`渲染 ${path}（${text}）`, async () => {
      window.history.pushState({}, '', path)
      render(<App />)
      await act(async () => {})
      expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    })
  }

  it('顶栏标题与底部两页签', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    await act(async () => {})
    expect(screen.getByRole('heading', { name: '量潮招聘' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '主导航' })
    expect(nav).toBeInTheDocument()
    // 页签为应聘、我的两个
    expect(within(nav).getAllByRole('link')).toHaveLength(2)
    for (const label of ['应聘', '我的']) {
      expect(within(nav).getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  for (const path of ['/apply', '/process', '/resume']) {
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
    expect(screen.getAllByText('招聘流程').length).toBeGreaterThan(0)
  })
})
