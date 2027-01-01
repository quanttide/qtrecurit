import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApplicationsError,
  applicationStage,
  DEFAULT_API_BASE,
  NOT_FOUND_MESSAGE,
  getMyApplication,
  submitApplication,
  type ApplicationPayload,
} from './applications'

function reply(body: unknown, status = 200): Response {
  return { status, text: async () => JSON.stringify(body) } as Response
}

const payload: ApplicationPayload = {
  mode: '生产实习期末考',
  name: '张三',
  email: 'zhangsan@example.com',
  school: '量潮大学',
  internship_type: '实习',
  job_type: '技术类',
  job_title: '',
  work_plan: { directions: ['量潮数据'], task: '完成客户数据分析任务', approach: '两周内交付报表' },
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('submitApplication', () => {
  it('向 /applications POST 表单载荷，并从包装响应取编号与查询凭证', async () => {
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

    const result = await submitApplication(payload)

    expect(result).toEqual({
      id: 'app_123',
      token: 'tok_secret',
      status: 'submitted',
      createdAt: '2026-12-21T02:30:00Z',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${DEFAULT_API_BASE}/applications`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual(payload)
  })

  it('400 字段校验错映射成中文人话，不抛原始响应', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        reply({ error: { code: 'VALIDATION_ERROR', message: 'email is required' } }, 400),
      ),
    )

    const error = await submitApplication(payload).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApplicationsError)
    const err = error as ApplicationsError
    expect(err.kind).toBe('validation')
    expect(err.status).toBe(400)
    expect(err.message).toContain('请填写邮箱')
    expect(err.message).not.toContain('email is required')
  })

  it('网络请求失败映射成网络提示', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await submitApplication(payload).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApplicationsError)
    expect((error as ApplicationsError).kind).toBe('network')
    expect((error as ApplicationsError).message).toContain('网络')
  })

  it('响应缺少查询凭证时报服务端错误而不是假装成功', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply({ application: { id: 'app_123', status: 'submitted' } }, 201)),
    )

    const error = await submitApplication(payload).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApplicationsError)
    expect((error as ApplicationsError).kind).toBe('server')
  })
})

describe('getMyApplication', () => {
  it('带编号与 token 查询，返回状态与审核回复', async () => {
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

    const record = await getMyApplication(' app_123 ', 'tok_secret')

    expect(record.id).toBe('app_123')
    expect(record.status).toBe('reviewing')
    expect(record.reviewNote).toBe('安排面谈')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${DEFAULT_API_BASE}/applications/app_123?token=tok_secret`)
    expect(init.method).toBe('GET')
  })

  it('404（凭证错或编号不存在）统一回「没查到，编号或凭证不对」', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply({ error: { code: 'NOT_FOUND', message: 'application not found' } }, 404)),
    )

    const error = await getMyApplication('app_123', 'wrong_token').catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApplicationsError)
    const err = error as ApplicationsError
    expect(err.kind).toBe('not_found')
    expect(err.status).toBe(404)
    expect(err.message).toBe(NOT_FOUND_MESSAGE)
    expect(err.message).toBe('没查到，编号或凭证不对')
  })

  it('编号或凭证为空时不发请求，直接回统一提示', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const error = await getMyApplication('', 'tok_secret').catch((err: unknown) => err)

    expect(fetchMock).not.toHaveBeenCalled()
    expect((error as ApplicationsError).kind).toBe('not_found')
    expect((error as ApplicationsError).message).toBe(NOT_FOUND_MESSAGE)
  })
})

describe('applicationStage', () => {
  it('按状态给出当前阶段与下一步', () => {
    expect(applicationStage('submitted')).toEqual({ stage: '已提交', next: '待安排笔试' })
    expect(applicationStage('reviewing')).toEqual({ stage: '笔试中', next: '等待笔试结果' })
    expect(applicationStage('written_passed')).toEqual({ stage: '笔试通过', next: '可申请面试' })
    expect(applicationStage('interviewing')).toEqual({ stage: '面试中', next: '等待面试结果' })
    expect(applicationStage('accepted')).toEqual({ stage: 'Offer', next: 'Offer 已发' })
  })
})
