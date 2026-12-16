import { describe, it, expect, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { openApp } from './support/user'
import { MOCK_ME_TOKEN, MOCK_POSITIONS } from './setup'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function urlOf(input: RequestInfo | URL): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
}

describe('考核台状态', () => {
  it('保存过查询凭证时自动接入并展示考核台', async () => {
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('数据工程师'))
    u.see('张三')
    u.see('证据进度')
    u.see('我的记录')
    u.see('下一步')
  })

  it('无效查询凭证给出接入失败提示，不展示假档案', async () => {
    const u = openApp('/')
    await u.type('查询凭证', 'bad-token')
    await u.click('接入')
    await waitFor(() => u.see('查询凭证无效，请重新接入'))
    u.see('凭查询凭证接入考核系统')
    expect(localStorage.getItem('qtrecurit.lite.query_token')).toBeNull()
  })

  it('过期查询凭证与原错误码对应提示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          { error: { code: 'QUERY_TOKEN_EXPIRED', message: 'query token expired' } },
          401,
        ),
      ),
    )
    const u = openApp('/')
    await u.type('查询凭证', 'expired-token')
    await u.click('接入')
    await waitFor(() => u.see('查询凭证已过期，请重新接入'))
  })

  it('已接入但未定岗：引导去岗位页，证据清单为空', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (urlOf(input).endsWith('/me')) {
          return jsonResponse({ id: 'c2', name: '李四', position: '', records: [] })
        }
        return jsonResponse({ error: { code: 'not_found', message: 'record not found' } }, 404)
      }),
    )
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('目标岗位'))
    u.see('未定')
    u.see('去岗位页查看在招岗位 →')
    u.see('下一步')
    u.see('暂无记录。')
  })

  it('目标岗位不可用：提示岗位不可用并引导回岗位页', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = urlOf(input)
        if (url.endsWith('/me')) {
          return jsonResponse({ id: 'c3', name: '王五', position: 'gone', records: [] })
        }
        return jsonResponse({ error: { code: 'not_found', message: 'record not found' } }, 404)
      }),
    )
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('岗位已下架或不存在'))
    u.see('去岗位页重新查看 →')
    u.see('岗位已下架或不存在，去岗位页重新查看')
  })

  it('闸门证据缺失时优先提示补齐闸门', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = urlOf(input)
        if (url.endsWith('/me')) {
          return jsonResponse({ id: 'c4', name: '赵六', position: 'data-engineer', records: [] })
        }
        if (url.endsWith('/positions/data-engineer')) {
          return jsonResponse(MOCK_POSITIONS[0])
        }
        return jsonResponse({ error: { code: 'not_found', message: 'record not found' } }, 404)
      }),
    )
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('数据工程师'))
    u.see('优先补齐：客户付费任务')
  })

  it('可更换目标岗位，保存后刷新目标岗位与考核要求', async () => {
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('数据工程师'))

    await u.click('更换目标岗位')
    await waitFor(() => u.see('设为目标岗位'))
    await u.select('选择目标岗位', 'executive-assistant')
    await u.click('设为目标岗位')

    await waitFor(() => u.see('执行助理 · 量潮科技'))
    u.see('考核路径待明确')
    u.see('该岗位尚未定义证据要求。')
  })

  it('缺失证据可提交记录，提交后进度与下一步更新', async () => {
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('数据工程师'))
    u.see('2 / 4')
    u.see('补齐：客户好评')

    await u.click('提交证据：客户好评')
    await u.type('证据标题', '客户好评截图')
    await u.type('补充说明', '客户已确认验收')
    await u.click('提交')

    await waitFor(() => u.see('命中记录：客户好评截图'))
    u.see('3 / 4')
    u.see('补齐：复盘记录')
    u.see('候选人提交')
  })

  it('岗位未定义考核要求时不编造路径与证据', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = urlOf(input)
        if (url.endsWith('/me')) {
          return jsonResponse({
            id: 'c5',
            name: '钱七',
            position: 'executive-assistant',
            records: [],
          })
        }
        if (url.endsWith('/positions/executive-assistant')) {
          return jsonResponse(MOCK_POSITIONS[1])
        }
        return jsonResponse({ error: { code: 'not_found', message: 'record not found' } }, 404)
      }),
    )
    localStorage.setItem('qtrecurit.lite.query_token', MOCK_ME_TOKEN)
    const u = openApp('/')
    await waitFor(() => u.see('执行助理'))
    u.see('考核路径待明确')
    u.see('该岗位尚未定义证据要求。')
    u.see('先看考核说明')
  })
})
