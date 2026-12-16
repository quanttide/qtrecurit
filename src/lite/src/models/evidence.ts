// 证据匹配（Lite 侧计算）：岗位认什么证据 × 我已有什么记录。
// 只算覆盖与缺口，不替甲方做评价或淘汰判断。

import type { Record } from './candidate'
import type { EvidenceRequirement } from './position'

export interface EvidenceMatch {
  requirement: EvidenceRequirement
  records: Record[]
  satisfied: boolean
  gate: boolean
}

export interface EvidenceProgress {
  total: number
  satisfied: number
  gateTotal: number
  gateSatisfied: number
}

export function matchEvidence(
  requirements: EvidenceRequirement[] = [],
  records: Record[] = [],
): EvidenceMatch[] {
  return requirements.map((requirement) => {
    const accepted = new Set(requirement.record_types ?? [])
    const matched = records.filter((record) => accepted.has(record.type))
    return {
      requirement,
      records: matched,
      satisfied: matched.length > 0,
      gate: requirement.gate === true,
    }
  })
}

export function summarizeEvidence(matches: EvidenceMatch[]): EvidenceProgress {
  const gates = matches.filter((match) => match.gate)
  return {
    total: matches.length,
    satisfied: matches.filter((match) => match.satisfied).length,
    gateTotal: gates.length,
    gateSatisfied: gates.filter((match) => match.satisfied).length,
  }
}
