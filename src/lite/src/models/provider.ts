// Provider 入口与错误契约：岗位、考核说明与候选人自查询共用同一个数据面。

// Provider 入口：生产走系统级 API 网关；本地/测试可用 VITE_QTRECURIT_API_BASE_URL 覆盖
const DEFAULT_API_BASE_URL = 'https://api.quanttide.com/qtrecurit'

export function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_QTRECURIT_API_BASE_URL as string | undefined
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '')
}

// ProviderError 保留 HTTP 状态与错误码，页面据此区分 401 的无效/过期/撤销与 404。
export class ProviderError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ProviderError'
    this.status = status
    this.code = code
  }
}

interface ErrorBody {
  error?: {
    code?: string
    message?: string
  }
}

export async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')

  const resp = await fetch(`${apiBaseUrl()}${path}`, { ...init, headers })
  if (!resp.ok) {
    let code = ''
    let message = ''
    try {
      const body = (await resp.json()) as ErrorBody
      code = body?.error?.code ?? ''
      message = body?.error?.message ?? ''
    } catch {
      // 非 JSON 错误体：保留状态码兜底
    }
    throw new ProviderError(resp.status, code, message || `request failed: ${resp.status}`)
  }
  return (await resp.json()) as T
}
