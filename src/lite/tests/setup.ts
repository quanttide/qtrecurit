import { afterEach, beforeEach, vi } from 'vitest'

// 测试默认不连线上 Provider：/positions 返回示例岗位，其余请求 404。
// 页面只从 Provider API 取岗位（site 岗位正本 → OSS → Provider /positions）。
export const MOCK_POSITIONS = [
  {
    id: 'data-engineer',
    name: '数据工程师',
    employer: 'qtacademy',
    employment: '实习',
    category: '技术类',
    duty: '负责系统架构设计、软件编程、算法开发、技术创新及相关技术支持工作。',
    assessment: {},
    evidence: [],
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

beforeEach(() => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.endsWith('/positions')) {
      return new Response(JSON.stringify(MOCK_POSITIONS), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    return new Response('not found', { status: 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})
