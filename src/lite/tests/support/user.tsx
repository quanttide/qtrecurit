import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect } from 'vitest'
import App from '../../src/App'

// 基础层：把整个 App 挂到一个地址上，只暴露用户看得见、点得到的动作。
// 用例一律按可访问角色（链接 / 按钮 / 标题）与屏幕上的文字操作——不碰 class 名、
// 不碰 data 载荷、不碰路由常量，于是改样式、改组件结构不会红，改了动线与文案才会红。

type Text = string | RegExp

// 读文字按「屏幕上出现过这段」算：字符串取子串，正则照常——用户不会因为标点差异读不到
function readMatch(text: Text) {
  return (content: string) => (typeof text === 'string' ? content.includes(text) : text.test(content))
}

// 点控件按可访问名字精确匹配：屏幕上的按钮、链接与开关各有各的标签，用户点的就是那个标签
function findClickable(name: Text): HTMLElement {
  const links = screen.queryAllByRole('link', { name })
  const buttons = screen.queryAllByRole('button', { name })
  const switches = screen.queryAllByRole('switch', { name })
  const hits = links.length > 0 ? links : buttons.length > 0 ? buttons : switches
  const role = links.length > 0 ? '链接' : buttons.length > 0 ? '按钮' : '开关'
  if (hits.length === 1) return hits[0]
  if (hits.length > 1) {
    throw new Error(`屏幕上的${role}「${name}」有 ${hits.length} 个，用户点不到唯一目标`)
  }
  const available = [
    ...screen.queryAllByRole('link'),
    ...screen.queryAllByRole('button'),
    ...screen.queryAllByRole('switch'),
  ]
    .map((el) => el.textContent?.trim() || el.getAttribute('aria-label') || '')
    .filter(Boolean)
  throw new Error(`屏幕上点不到「${name}」；现在可点的是：${available.join('、') || '（一个都没有）'}`)
}

// 点完把 React 的收尾跑干净：地址栏是同步变的，页面重画是异步的，
// 不 flush 的话下一步读到的还是上一屏（返回尤其明显——popstate 不在点击事件里）
async function tap(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  await user.click(el)
  await act(async () => {})
}

function screenText(): string {
  return (document.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300)
}

export interface User {
  // 屏幕上有这段话
  see(text: Text): void
  // 屏幕上没有这段话
  notSee(text: Text): void
  // 有这个标题
  seeHeading(name: Text): void
  // 屏幕上的二级标题，按出现顺序——页面是不是空页看它
  headings(): string[]
  // 在带标签的输入框里填入文字（会先清空原值）
  type(label: Text, value: string): Promise<void>
  // 在带标签的下拉框里选择选项
  select(label: Text, value: string): Promise<void>
  // 点链接或按钮（链接优先）
  click(name: Text): Promise<void>
  // 点顶栏返回
  clickBack(): Promise<void>
  // 顶栏有没有返回（压入页才有）
  hasBack(): boolean
  // 底部页签的标签，按顺序；空数组＝页签被隐藏
  tabs(): string[]
  // 链接指向的地址
  href(name: Text): string | null
  // 当前地址
  url(): string
}

export function openApp(path: string): User {
  window.history.pushState({}, '', path)
  render(<App />)
  const user = userEvent.setup()

  return {
    see(text) {
      if (screen.queryAllByText(readMatch(text)).length === 0) {
        throw new Error(`屏幕上看不到「${text}」；当前页面是：${screenText()}`)
      }
    },
    notSee(text) {
      expect(screen.queryAllByText(readMatch(text))).toHaveLength(0)
    },
    seeHeading(name) {
      if (screen.queryAllByRole('heading', { name }).length === 0) {
        const titles = screen
          .queryAllByRole('heading')
          .map((el) => el.textContent?.trim() ?? '')
          .join('、')
        throw new Error(`屏幕上没有标题「${name}」；现在的标题是：${titles || '（一个都没有）'}`)
      }
    },
    headings() {
      return screen
        .queryAllByRole('heading', { level: 2 })
        .map((el) => el.textContent?.trim() ?? '')
    },
    async type(label, value) {
      const input = screen.getByLabelText(label)
      await user.clear(input)
      await user.type(input, value)
    },
    async select(label, value) {
      const select = screen.getByLabelText(label)
      await user.selectOptions(select, value)
    },
    async click(name) {
      await tap(user, findClickable(name))
    },
    async clickBack() {
      await tap(user, findClickable('返回'))
    },
    hasBack() {
      return screen.queryAllByRole('button', { name: '返回' }).length > 0
    },
    tabs() {
      const nav = screen.queryByRole('navigation', { name: '主导航' })
      if (!nav) return []
      return within(nav)
        .queryAllByRole('link')
        .map((el) => el.textContent?.trim() ?? '')
    },
    href(name) {
      return findClickable(name).getAttribute('href')
    },
    url() {
      return window.location.pathname
    },
  }
}
