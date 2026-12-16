import { afterEach, beforeEach, vi } from 'vitest'

// 测试默认不连线上 Provider：/positions、/positions/{id}、/me 与候选人写接口都返回示例数据。
export const MOCK_ME_TOKEN = 'test-query-token'

export const MOCK_POSITIONS = [
  {
    id: 'data-engineer',
    name: '数据工程师',
    employer: 'qtacademy',
    employment: '实习',
    category: '技术类',
    duty: '负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。',
    assessment: {
      mode: '标准模式',
      direction: '数据',
      sections: ['process', 'scoring'],
    },
    evidence: [
      {
        id: 'paid-task',
        title: '客户付费任务',
        description: '完成一次客户付费任务',
        record_types: ['历史行为'],
        gate: true,
      },
      {
        id: 'client-review',
        title: '客户好评',
        description: '拿到客户好评',
        record_types: ['客户好评'],
      },
      {
        id: 'retro',
        title: '复盘记录',
        description: '提交复盘',
        record_types: ['复盘'],
      },
      {
        id: 'peer-review',
        title: '同伴协作',
        record_types: ['协作'],
      },
    ],
  },
  {
    id: 'executive-assistant',
    name: '执行助理',
    employer: 'qttech',
    employment: '实习',
    category: '管理类',
    duty: '负责高管日程与会议组织、任务跟踪与落实反馈、重要事项跨部门协调等工作。',
    assessment: {},
    evidence: [],
  },
]

interface MockRecord {
  type: string
  title: string
  description?: string
  date?: string
  source?: string
  status?: string
}

interface MockCandidate {
  id: string
  name: string
  level?: string
  track?: string
  position?: string
  records: MockRecord[]
}

export const MOCK_CANDIDATE: MockCandidate = {
  id: 'c1',
  name: '张三',
  level: '实训生',
  track: 'T0-A',
  position: 'data-engineer',
  records: [
    {
      type: '问卷分析',
      title: '责任心问卷',
      description: '结构化问卷分析结果',
      date: '2026-08-01',
      source: 'CLI 采集',
      status: 'done',
    },
    {
      type: '历史行为',
      title: '实训项目交付',
      description: '按时交付数据分析任务',
      date: '2026-08-05',
      source: '考核沉淀',
      status: 'done',
    },
    {
      type: '协作',
      title: '同伴评价',
      date: '2026-08-06',
      source: '考核沉淀',
      status: 'done',
    },
  ],
}

let mockCandidate: MockCandidate

function resetMockCandidate() {
  mockCandidate = JSON.parse(JSON.stringify(MOCK_CANDIDATE)) as MockCandidate
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function authorized(init?: RequestInit): boolean {
  return new Headers(init?.headers).get('Authorization') === `Bearer ${MOCK_ME_TOKEN}`
}

beforeEach(() => {
  localStorage.clear()
  resetMockCandidate()

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const method = (init?.method ?? 'GET').toUpperCase()

    if (url.endsWith('/positions')) {
      return jsonResponse(MOCK_POSITIONS)
    }
    const positionMatch = url.match(/\/positions\/([^/?]+)(?:\?|$)/)
    if (positionMatch) {
      const id = decodeURIComponent(positionMatch[1])
      const position = MOCK_POSITIONS.find((item) => item.id === id)
      if (!position) {
        return jsonResponse({ error: { code: 'not_found', message: 'record not found' } }, 404)
      }
      return jsonResponse(position)
    }
    if (url.endsWith('/me/position') && method === 'PUT') {
      if (!authorized(init)) {
        return jsonResponse(
          { error: { code: 'authorization_required', message: 'authorization required' } },
          401,
        )
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { position?: string }
      const next = (body.position ?? '').trim()
      if (next && !MOCK_POSITIONS.some((item) => item.id === next)) {
        return jsonResponse({ error: { code: 'not_found', message: 'position not found' } }, 404)
      }
      if (next) {
        mockCandidate.position = next
      } else {
        delete mockCandidate.position
      }
      return jsonResponse(mockCandidate)
    }
    if (url.endsWith('/me/records') && method === 'POST') {
      if (!authorized(init)) {
        return jsonResponse(
          { error: { code: 'authorization_required', message: 'authorization required' } },
          401,
        )
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        type?: string
        title?: string
        description?: string
        date?: string
      }
      if (!body.type || !body.title) {
        return jsonResponse(
          { error: { code: 'VALIDATION_ERROR', message: 'type and title are required' } },
          400,
        )
      }
      mockCandidate.records.push({
        type: body.type,
        title: body.title,
        description: body.description ?? '',
        date: body.date || '2026-12-16',
        source: '候选人提交',
        status: 'submitted',
      })
      return jsonResponse(mockCandidate, 201)
    }
    if (url.endsWith('/me')) {
      if (authorized(init)) {
        return jsonResponse(mockCandidate)
      }
      return jsonResponse(
        { error: { code: 'authorization_required', message: 'authorization required' } },
        401,
      )
    }
    return jsonResponse({ error: { code: 'not_found', message: 'not found' } }, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})
