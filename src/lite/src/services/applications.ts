// 申请服务：Lite 与 Provider 申请 API 的唯一出入口。
// POST /applications 公开提交（落库，服务端生成编号/状态/时间，并回显查询凭证）；
// GET /applications/{id}?token=… 由本人凭查询凭证查进度——编号不存在与凭证错回同一种结果。
// 基址缺省 https://api.quanttide.com/qtrecurit，部署到别处用 VITE_QTRECURIT_API_BASE 覆盖，不改代码。

export const DEFAULT_API_BASE = 'https://api.quanttide.com/qtrecurit'

// 查询失败的统一提示：不区分「编号不存在」与「凭证不对」，避免把别人的申请探出来
export const NOT_FOUND_MESSAGE = '没查到，编号或凭证不对'

export interface WorkPlanPayload {
  directions?: string[]
  task?: string
  approach?: string
  support?: string
  split?: string
}

// 与 Provider 的 application 契约同构：正文只提交表单字段，服务端字段一律不提交
export interface ApplicationPayload {
  mode: string
  name: string
  email: string
  school?: string
  internship_type: string
  job_type: string
  job_title?: string
  work_plan: WorkPlanPayload
}

export interface ApplicationSubmission {
  id: string
  token: string
  status: string
  createdAt: string
}

export interface ApplicationRecord {
  id: string
  status: string
  mode: string
  name: string
  reviewNote: string
  createdAt: string
  updatedAt: string
}

export interface RequestOptions {
  // 只给测试与自建环境用：不传则按环境变量与缺省基址
  baseUrl?: string
  signal?: AbortSignal
}

export type ApplicationsErrorKind = 'network' | 'validation' | 'not_found' | 'server'

export class ApplicationsError extends Error {
  readonly kind: ApplicationsErrorKind
  readonly status: number
  readonly code: string

  constructor(kind: ApplicationsErrorKind, message: string, status = 0, code = '') {
    super(message)
    this.name = 'ApplicationsError'
    this.kind = kind
    this.status = status
    this.code = code
  }
}

// Provider 的校验文案是英文，屏幕上给中文；未知的照原文带上，不吞掉服务端理由
const PROVIDER_MESSAGE_ZH: Record<string, string> = {
  'invalid request body': '请求格式不正确',
  'mode is required': '请选择考核模式',
  'invalid mode': '考核模式不正确',
  'name is required': '请填写姓名',
  'email is required': '请填写邮箱',
  'invalid email': '邮箱格式不正确',
  'invalid internship_type': '意向实习类型不正确',
  'invalid job_type': '意向职务类型不正确',
  'invalid direction': '方向不正确',
  'task is required': '请填写想做什么',
}

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  submitted: '已提交',
  reviewing: '笔试中',
  accepted: 'Offer 已发',
  rejected: '未通过',
}

export interface ApplicationStage {
  stage: string
  next: string
}

const APPLICATION_STAGE_MAP: Record<string, ApplicationStage> = {
  submitted: { stage: '已提交', next: '待安排笔试' },
  '已提交': { stage: '已提交', next: '待安排笔试' },
  reviewing: { stage: '笔试中', next: '等待笔试结果' },
  written: { stage: '笔试中', next: '等待笔试结果' },
  '笔试中': { stage: '笔试中', next: '等待笔试结果' },
  written_passed: { stage: '笔试通过', next: '可申请面试' },
  'written-passed': { stage: '笔试通过', next: '可申请面试' },
  '笔试通过': { stage: '笔试通过', next: '可申请面试' },
  interviewing: { stage: '面试中', next: '等待面试结果' },
  interview: { stage: '面试中', next: '等待面试结果' },
  '面试中': { stage: '面试中', next: '等待面试结果' },
  offer: { stage: 'Offer', next: 'Offer 已发' },
  'offer-sent': { stage: 'Offer', next: 'Offer 已发' },
  accepted: { stage: 'Offer', next: 'Offer 已发' },
  'Offer': { stage: 'Offer', next: 'Offer 已发' },
  rejected: { stage: '未通过', next: '可重考一次或关注下一次机会' },
}

export function applicationStage(status: string): ApplicationStage {
  const clean = status.trim()
  return APPLICATION_STAGE_MAP[clean] ?? { stage: clean || '未知', next: '等待更新' }
}

export function statusLabel(status: string): string {
  return APPLICATION_STATUS_LABELS[status] ?? status
}

// 提交时间按本地时区写成「2026-12-21 10:30」；解不出的原样回，不编时间
export function formatSubmittedAt(value: string): string {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return value || '—'
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function resolveBaseUrl(baseUrl?: string): string {
  const fromEnv = typeof import.meta.env.VITE_QTRECURIT_API_BASE === 'string' ? import.meta.env.VITE_QTRECURIT_API_BASE : ''
  const base = (baseUrl ?? '').trim() || fromEnv.trim() || DEFAULT_API_BASE
  return base.replace(/\/+$/, '')
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function stringField(source: Record<string, unknown> | null, key: string): string {
  const value = source?.[key]
  return typeof value === 'string' ? value.trim() : ''
}

function pickToken(source: Record<string, unknown> | null): string {
  for (const key of ['queryToken', 'query_token', 'token']) {
    const value = stringField(source, key)
    if (value) return value
  }
  return ''
}

// 响应有两种形状：新版 {"application":{…},"queryToken":"…"}；旧版扁平 application 字段。
// 只读这一处，Provider 再调形状也只改这里。
function pickApplication(source: Record<string, unknown> | null): {
  application: Record<string, unknown> | null
  token: string
} {
  const nested = asRecord(source?.application ?? null)
  return {
    application: nested ?? source,
    token: pickToken(source) || pickToken(nested),
  }
}

function errorDetail(body: unknown): { code: string; message: string } {
  const record = asRecord(body)
  const nested = asRecord(record?.error ?? null)
  const rawMessage = stringField(nested, 'message') || stringField(record, 'message')
  const message = PROVIDER_MESSAGE_ZH[rawMessage] ?? rawMessage
  const code = stringField(nested, 'code') || stringField(record, 'code')
  return { code, message }
}

function serverError(status: number, body: unknown): ApplicationsError {
  const detail = errorDetail(body)
  if (status === 400 || status === 422) {
    const text = detail.message
      ? `提交内容没有通过校验：${detail.message}`
      : '提交内容没有通过校验，请检查表单后重试'
    return new ApplicationsError('validation', text, status, detail.code)
  }
  const text = detail.message
    ? `服务端没有接受：${detail.message}`
    : `服务端暂时不可用（HTTP ${status}），请稍后重试`
  return new ApplicationsError('server', text, status, detail.code)
}

async function requestJson(
  path: string,
  init: RequestInit,
  options: RequestOptions,
): Promise<{ status: number; body: unknown }> {
  let response: Response
  try {
    response = await fetch(`${resolveBaseUrl(options.baseUrl)}${path}`, { ...init, signal: options.signal })
  } catch {
    throw new ApplicationsError('network', '网络不通，请求没有发到服务器，请检查网络后重试')
  }

  let text = ''
  try {
    text = await response.text()
  } catch {
    // 读不出响应正文就按空处理，交给下面的状态码判断
  }
  let body: unknown = null
  if (text.trim()) {
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
  }
  return { status: response.status, body }
}

function recordFrom(source: Record<string, unknown> | null): ApplicationRecord {
  return {
    id: stringField(source, 'id'),
    status: stringField(source, 'status'),
    mode: stringField(source, 'mode'),
    name: stringField(source, 'name'),
    reviewNote: stringField(source, 'review_note') || stringField(source, 'reviewNote'),
    createdAt: stringField(source, 'created_at') || stringField(source, 'createdAt'),
    updatedAt: stringField(source, 'updated_at') || stringField(source, 'updatedAt'),
  }
}

// 公开提交：成功回申请编号与查询凭证，失败抛 ApplicationsError（文案可直接给用户看）
export async function submitApplication(
  payload: ApplicationPayload,
  options: RequestOptions = {},
): Promise<ApplicationSubmission> {
  const { status, body } = await requestJson(
    '/applications',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    },
    options,
  )

  if (status < 200 || status >= 300) throw serverError(status, body)

  const root = asRecord(body)
  const { application, token } = pickApplication(root)
  const id = stringField(application, 'id')
  if (!id || !token) {
    throw new ApplicationsError(
      'server',
      '服务端没有返回申请编号或查询凭证，请联系 hr@quanttide.com 核对是否已收到',
      status,
    )
  }
  return {
    id,
    token,
    status: stringField(application, 'status') || 'submitted',
    createdAt: stringField(application, 'created_at') || stringField(application, 'createdAt'),
  }
}

// 本人查询：编号 + 凭证；凭证错、编号不存在、已删除都按同一种「没找到」处理
export async function getMyApplication(
  id: string,
  token: string,
  options: RequestOptions = {},
): Promise<ApplicationRecord> {
  const cleanId = id.trim()
  const cleanToken = token.trim()
  if (!cleanId || !cleanToken) {
    throw new ApplicationsError('not_found', NOT_FOUND_MESSAGE)
  }

  const path = `/applications/${encodeURIComponent(cleanId)}?token=${encodeURIComponent(cleanToken)}`
  const { status, body } = await requestJson(path, { method: 'GET', headers: { Accept: 'application/json' } }, options)

  if (status === 400 || status === 401 || status === 403 || status === 404) {
    const detail = errorDetail(body)
    throw new ApplicationsError('not_found', NOT_FOUND_MESSAGE, status, detail.code)
  }
  if (status < 200 || status >= 300) throw serverError(status, body)

  const root = asRecord(body)
  const record = recordFrom(pickApplication(root).application)
  if (!record.id) {
    throw new ApplicationsError('server', '服务端返回的申请数据不完整，请稍后重试', status)
  }
  return record
}

// 给页面直接用的一句话错误：类型化的抛自己的话，意外的抛通用兜底，不静默
export function describeError(error: unknown): string {
  if (error instanceof ApplicationsError) return error.message
  return '请求失败，请稍后重试'
}
