import { describe, it, expect } from 'vitest'
import { matchEvidence, summarizeEvidence } from './evidence'

const requirements = [
  { id: 'paid-task', title: '客户付费任务', record_types: ['历史行为'], gate: true },
  { id: 'client-review', title: '客户好评', record_types: ['客户好评'] },
  { id: 'peer-review', title: '同伴协作', record_types: ['协作'] },
]

describe('证据匹配', () => {
  it('按记录类型命中要求，并统计总进度与闸门进度', () => {
    const records = [
      { type: '历史行为', title: '实训项目交付' },
      { type: '协作', title: '同伴评价' },
      { type: '问卷分析', title: '责任心问卷' },
    ]
    const matches = matchEvidence(requirements, records)

    expect(matches.map((match) => match.satisfied)).toEqual([true, false, true])
    expect(matches.map((match) => match.gate)).toEqual([true, false, false])
    expect(matches[0].records.map((record) => record.title)).toEqual(['实训项目交付'])
    expect(summarizeEvidence(matches)).toEqual({
      total: 3,
      satisfied: 2,
      gateTotal: 1,
      gateSatisfied: 1,
    })
  })

  it('同一条记录可同时命中多个要求，不被消耗', () => {
    const reusable = [
      { id: 'a', title: 'A', record_types: ['历史行为'] },
      { id: 'b', title: 'B', record_types: ['历史行为'] },
    ]
    const matches = matchEvidence(reusable, [{ type: '历史行为', title: '同一份交付' }])
    expect(matches.every((match) => match.satisfied)).toBe(true)
    expect(matches.every((match) => match.records.length === 1)).toBe(true)
  })

  it('空要求与空记录返回零进度', () => {
    expect(summarizeEvidence(matchEvidence([], []))).toEqual({
      total: 0,
      satisfied: 0,
      gateTotal: 0,
      gateSatisfied: 0,
    })
    expect(summarizeEvidence(matchEvidence(requirements, []))).toEqual({
      total: 3,
      satisfied: 0,
      gateTotal: 1,
      gateSatisfied: 0,
    })
  })
})
