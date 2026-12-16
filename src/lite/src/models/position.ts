// 岗位契约：Provider 的 GET /positions 只读返回；广告面字段正本是 site 的岗位数据，
// 经 Provider 种子落到 OSS 后由 Lite 读取，页面不复制一份岗位正文。

export interface Position {
  id: string
  name: string
  employer: string
  employment?: string
  category?: string
  duty?: string
  salary?: string
}

// Provider 入口：生产走系统级 API 网关；本地/测试可用 VITE_QTRECURIT_API_BASE_URL 覆盖
const DEFAULT_API_BASE_URL = 'https://api.quanttide.com/qtrecurit'

export function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_QTRECURIT_API_BASE_URL as string | undefined
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '')
}

export async function fetchPositions(signal?: AbortSignal): Promise<Position[]> {
  const resp = await fetch(`${apiBaseUrl()}/positions`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!resp.ok) {
    throw new Error(`positions request failed: ${resp.status}`)
  }
  const data: unknown = await resp.json()
  if (!Array.isArray(data)) {
    throw new Error('positions response is not an array')
  }
  return data as Position[]
}
