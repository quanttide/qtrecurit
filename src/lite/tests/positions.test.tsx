import { describe, it, expect, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { openApp } from './support/user'
import { MOCK_POSITIONS } from './setup'

// 用例层：岗位页签是 Provider 岗位数据的入口——从底部页签进、按雇主分组看岗位、失败不白屏。
describe('岗位页签', () => {
  it('从底部页签进入岗位：展示 Provider 返回的岗位、职责与雇主分组', async () => {
    const u = openApp('/')
    await u.click('岗位')
    expect(u.url()).toBe('/positions')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
    expect(u.hasBack()).toBe(false)

    await waitFor(() => u.see('数据工程师'))
    u.seeHeading('在招岗位')
    u.seeHeading('量潮科技')
    u.seeHeading('量潮实训基地')
    u.see(MOCK_POSITIONS[0].duty)
    u.see('执行助理')
  })

  it('Provider 不可用时给出错误态，不白屏', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream error', { status: 500 })),
    )
    const u = openApp('/positions')
    expect(u.tabs()).toEqual(['岗位', '考核', '我的'])
    await waitFor(() => u.see('岗位暂时加载不出来'))
    u.seeHeading('在招岗位')
  })
})
