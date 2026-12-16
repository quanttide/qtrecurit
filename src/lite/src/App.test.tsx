import { describe, it, expect } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from './App'

// 冒烟：页签三页、压入四页必须渲染出内容。白屏（坏 import、渲染期崩溃、内容定位失败）会在这里失败
describe('页面渲染冒烟', () => {
  const routes = [
    { path: '/', text: '以真实创业环境为中心的招聘考核机制' },
    { path: '/', text: '三级漏斗' },
    { path: '/', text: '从「学生心态」到「乙方心态」' },
    { path: '/positions', text: '在招岗位' },
    { path: '/process', text: '「微型创业」式考核' },
    { path: '/process', text: '具体的考核过程' },
    { path: '/process', text: '了解动态' },
    { path: '/scoring', text: '评估标准与结果' },
    { path: '/scoring', text: '评分规则' },
    { path: '/scoring', text: '审议结果' },
    { path: '/teaching', text: '课堂模式考核标准' },
    { path: '/teaching', text: /复现课程示例不计/ },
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

  it('顶栏标题与底部三页签', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: '量潮招聘' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '主导航' })
    expect(nav).toBeInTheDocument()
    // 评分不单独成页签：页签为岗位、考核与我的三个
    expect(within(nav).getAllByRole('link')).toHaveLength(3)
    for (const label of ['岗位', '考核', '我的']) {
      expect(within(nav).getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  for (const path of ['/process', '/scoring', '/teaching', '/materials']) {
    it(`压入页 ${path} 隐藏底部导航`, () => {
      window.history.pushState({}, '', path)
      render(<App />)
      expect(screen.queryByRole('navigation', { name: '主导航' })).toBeNull()
    })
  }

  it('未知路径回考核台', () => {
    window.history.pushState({}, '', '/whatever')
    render(<App />)
    expect(screen.getAllByText('以真实创业环境为中心的招聘考核机制').length).toBeGreaterThan(0)
  })

  it('考核台出通往各页的入口', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    const nav = screen.getByRole('navigation', { name: '考核内容' })
    expect(nav).toHaveTextContent('具体的考核过程')
    expect(nav).toHaveTextContent('课堂模式考核标准')
    expect(nav).toHaveTextContent('简历要求')
    expect(nav).toHaveTextContent('求职信要求')
  })
})
