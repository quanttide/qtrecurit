import { describe, expect, it } from 'vitest'
import { section } from './assessment'
import type { Block } from './assessment'
import { CORE_SKETCH, HIRING_FLOW, MATERIAL_EXAMPLES, MINE_STATUS, STEP_RESULTS, TEACHING_KEYS } from './display'

// 展示层数据的名称必须锚定正本：流程产出对齐考核过程五步、关键标注落在期末考四步上。
// 正本改了这里会红；示意案例只做结构自检（有标题、有条目、挂在两节之后）。

function listOf(name: string) {
  const list = section(name)?.blocks.find(
    (b): b is Extract<Block, { kind: 'list' }> => b.kind === 'list',
  )
  if (!list) throw new Error(`正本小节 ${name} 缺列表块`)
  return list.items
}

describe('展示层数据锚定正本', () => {
  it('应聘四段流程：报名 → 笔试 → 面试 → Offer', () => {
    expect(HIRING_FLOW.map(step => step.name)).toEqual(['报名', '笔试', '面试', 'Offer'])
  })

  it('流程产出与考核过程五步逐一对应', () => {
    const names = listOf('process').map(item => item.name)
    expect(names).toEqual(['了解动态', '报名生产实习课程', '完成期末考', '申请面试', '试用观察'])
    expect(STEP_RESULTS.map(step => step.name)).toEqual(names)
  })

  it('期末考两个关键都落在正本环节上', () => {
    const names = listOf('teaching').map(item => item.name)
    for (const key of TEACHING_KEYS) {
      expect(names).toContain(key.name)
    }
  })

  it('示意案例挂在简历与求职信两节之后，每条都有标签与正文', () => {
    expect(MATERIAL_EXAMPLES.map(group => group.after)).toEqual([
      'resume',
      'resume',
      'resume',
      'resume',
      'cover-letter',
    ])
    for (const group of MATERIAL_EXAMPLES) {
      expect(group.title).toBeTruthy()
      expect(group.items.length).toBeGreaterThan(0)
      for (const item of group.items) {
        expect(item.label).toBeTruthy()
        expect(item.text).toBeTruthy()
      }
    }
  })

  it('核心示意与档案状态卡齐备', () => {
    expect(CORE_SKETCH.you).toContain('乙方')
    expect(CORE_SKETCH.qt).toContain('甲方')
    expect(CORE_SKETCH.edge).toContain('客户付费任务')
    expect(MINE_STATUS.state).toBe('尚未接入')
    expect(MINE_STATUS.afterAccess).toEqual(['评估记录', '信任记录'])
    expect(MINE_STATUS.queryBy).toBe('查询凭证')
  })
})
