import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import Applyment from './Applyment'

function reply(body: unknown, status = 200): Response {
  return { status, text: async () => JSON.stringify(body) } as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function fillStandardForm(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText('考核模式'), '标准模式')
  await user.type(screen.getByLabelText(/姓名/), '张三')
  await user.type(screen.getByLabelText(/邮箱/), 'zhangsan@example.com')
  await user.click(screen.getByRole('button', { name: '量潮数据' }))
  await user.type(screen.getByLabelText(/想做什么/), '完成客户数据分析任务')
}

describe('Applyment 提交落库', () => {
  it('提交成功后同页展示申请编号、查询凭证与保存提示', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      reply(
        {
          application: { id: 'app_123', status: 'submitted', created_at: '2026-12-21T02:30:00Z' },
          queryToken: 'tok_secret',
        },
        201,
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<Applyment />)

    await fillStandardForm(user)
    await user.click(screen.getByRole('button', { name: '提交申请' }))

    expect(await screen.findByText('你的申请已提交')).toBeInTheDocument()
    expect(screen.getByText('app_123')).toBeInTheDocument()
    expect(screen.getByText('tok_secret')).toBeInTheDocument()
    expect(screen.getByText('把凭证存好，以后凭它看进度')).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain('/qtrecurit/applications')
    expect(init.method).toBe('POST')
    const sent = JSON.parse(init.body)
    expect(sent.mode).toBe('标准模式')
    expect(sent.name).toBe('张三')
    expect(sent.work_plan.task).toBe('完成客户数据分析任务')
    expect(sent.work_plan.directions).toEqual(['量潮数据'])
  })

  it('未填必填项时不发请求，仍给出补全提示', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<Applyment />)

    await user.click(screen.getByRole('button', { name: '提交申请' }))

    expect(screen.getByRole('alert')).toHaveTextContent('请补全：考核模式、姓名、邮箱')
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled())
  })

  it('服务端校验失败时把中文错误显示在页面上', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply({ error: { code: 'VALIDATION_ERROR', message: 'invalid email' } }, 400)),
    )
    const user = userEvent.setup()
    render(<Applyment />)

    await fillStandardForm(user)
    await user.click(screen.getByRole('button', { name: '提交申请' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('邮箱格式不正确')
    expect(screen.queryByText('你的申请已提交')).toBeNull()
  })

  it('保留只能邮件提交时用的生成邮件入口', async () => {
    const user = userEvent.setup()
    render(<Applyment />)

    expect(screen.getByText('只能邮件提交时用：生成报名邮件')).toBeInTheDocument()
    await fillStandardForm(user)
    await user.click(screen.getByRole('button', { name: '生成邮件' }))

    expect(screen.getByText('✓ 已生成，发至 recurit@quanttide.cn')).toBeInTheDocument()
    expect(screen.getByText('标准模式-张三')).toBeInTheDocument()
  })
})
