// 候选人档案与查询凭证：Lite 的唯一身份是查询凭证，凭它读取自己的考核状态。

import { requestJson } from './provider'

export interface Record {
  type: string
  title: string
  description?: string
  date?: string
  source?: string
  status?: string
}

export interface Candidate {
  id: string
  name: string
  level?: string
  track?: string
  position?: string
  records?: Record[]
}

const QUERY_TOKEN_KEY = 'qtrecurit.lite.query_token'

export function loadQueryToken(): string {
  try {
    return localStorage.getItem(QUERY_TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveQueryToken(token: string): void {
  try {
    localStorage.setItem(QUERY_TOKEN_KEY, token)
  } catch {
    // 隐私模式等存储受限场景：本次会话仍可用，只是不持久化
  }
}

export function clearQueryToken(): void {
  try {
    localStorage.removeItem(QUERY_TOKEN_KEY)
  } catch {
    // 同上
  }
}

export interface RecordInput {
  type: string
  title: string
  description?: string
  date?: string
}

export async function fetchMe(token: string, signal?: AbortSignal): Promise<Candidate> {
  return requestJson<Candidate>('/me', {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
}

export async function updateMyPosition(
  token: string,
  position: string,
  signal?: AbortSignal,
): Promise<Candidate> {
  return requestJson<Candidate>('/me/position', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ position }),
    signal,
  })
}

export async function submitMyRecord(
  token: string,
  input: RecordInput,
  signal?: AbortSignal,
): Promise<Candidate> {
  return requestJson<Candidate>('/me/records', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    signal,
  })
}

export function authErrorMessage(code: string): string {
  if (code === 'QUERY_TOKEN_EXPIRED') return '查询凭证已过期，请重新接入'
  if (code === 'QUERY_TOKEN_REVOKED') return '查询凭证已撤销，请重新接入'
  return '查询凭证无效，请重新接入'
}
