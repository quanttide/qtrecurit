// 岗位契约：Provider 的 GET /positions 只读返回；广告面字段正本是 site 的岗位数据，
// 经 Provider 种子落到 OSS 后由 Lite 读取，页面不复制一份岗位正文。
// assessment / evidence 供考核系统读取。

import { apiBaseUrl, requestJson } from './provider'

export { apiBaseUrl }

export interface PositionAssessment {
  mode?: string
  direction?: string
  sections?: string[]
}

export interface EvidenceRequirement {
  id: string
  title: string
  description?: string
  record_types: string[]
  gate?: boolean
}

export interface Position {
  id: string
  name: string
  employer: string
  employment?: string
  category?: string
  duty?: string
  salary?: string
  assessment?: PositionAssessment
  evidence?: EvidenceRequirement[]
}

export async function fetchPositions(signal?: AbortSignal): Promise<Position[]> {
  const data = await requestJson<unknown>('/positions', { signal })
  if (!Array.isArray(data)) {
    throw new Error('positions response is not an array')
  }
  return data as Position[]
}

export async function fetchPosition(id: string, signal?: AbortSignal): Promise<Position> {
  return requestJson<Position>(`/positions/${encodeURIComponent(id)}`, { signal })
}
