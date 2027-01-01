import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import Mine from './Mine'

function reply(body: unknown, status = 200): Response {
  return { status, text: async () => JSON.stringify(body) } as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

async function query(user: ReturnType<typeof userEvent.setup>, id: string, token: string) {
  await user.type(screen.getByLabelText('申请编号'), id)
  await user.type(screen.getByLabelText('查询凭证'), token)
  await user.click(screen.getByRole('button', { name: '查询进度' }))
}

describe('Mine 本人查进度', () => {
  it('查询成功展示状态与审核回复，且不把凭证写入 localStorage', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      reply({
        application: {
          id: 'app_123',
          status: 'reviewing',
          mode: '生产实习期末考',
          name: '张三',
          review_note: '安排面谈',
          created_at: '2026-12-21T02:30:00Z',
          updated_at: '2026-12-21T03:00:00Z',
        },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<Mine />)

    expect(screen.getByText('看我的申请进度')).toBeInTheDocument()
    expect(screen.getByText(/还没有查询数据/)).toBeInTheDocument()
    await query(user, 'app_123', 'tok_secret')

    expect(await screen.findByText(/笔试中/)).toBeInTheDocument()
    expect(screen.getByText(/下一步：等待笔试结果/)).toBeInTheDocument()
    expect(screen.getByText(/审核回复：安排面谈/)).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`https://api.quanttide.com/qtrecurit/applications/app_123?token=tok_secret`)
    expect(init.method).toBe('GET')
    expect(localStorage.length).toBe(0)
  })

  it('凭证错（404）回人话「没查到，编号或凭证不对」', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply({ error: { code: 'NOT_FOUND', message: 'application not found' } }, 404)),
    )
    const user = userEvent.setup()
    render(<Mine />)

    await query(user, 'app_123', 'wrong_token')

    expect(await screen.findByRole('alert')).toHaveTextContent('没查到，编号或凭证不对')
    expect(screen.queryByText(/审核回复/)).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})
