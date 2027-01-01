import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { sections, section, sectionsOf } from './assessment'

// 正本：site 考核页与报名页。lite 只搬不改写，逐句比对，site 改了这里必须同步。
// 路径按运行目录找（npm test 在 src/lite 下跑，site 是它的兄弟目录）；
// lite 日后独立成仓时找不到正本，这条比对自然跳过
const SITE_PAGES = ['Assessment.tsx', 'Application.tsx']
const SITE_SOURCES = SITE_PAGES.map(
  (page) =>
    [
      resolve(process.cwd(), '../site/src/pages', page),
      resolve(process.cwd(), 'src/site/src/pages', page),
    ].find((path) => existsSync(path)) ?? '',
)
const HAS_SITE = SITE_SOURCES.every((path) => path !== '')

const EXPECTED_NAMES = [
  'brief',
  'cover-letter',
  'evaluation',
  'expectation',
  'mindset',
  'overview',
  'process',
  'resume',
  'scoring',
  'support',
  'teaching',
  'tiers',
]

describe('考核内容库', () => {
  it('12 个小节全部载入，文件名与 name 一致', () => {
    expect(sections.map((item) => item.name)).toEqual(EXPECTED_NAMES)
  })

  it('一条路径：笔试 → 面试 → 试用', () => {
    const path = section('tiers')
    expect(path).toBeDefined()
    expect(path?.title).toBe('一条路径')
    const flow = path?.blocks.find((block) => block.kind === 'path')
    expect(flow?.kind).toBe('path')
    if (flow?.kind !== 'path') return
    expect(flow.stages.map((stage) => stage.name)).toEqual(['笔试', '面试', '试用'])
    expect(flow.stages.map((stage) => stage.description)).toEqual([
      '先在量潮课堂完成生产实习课程的期末考',
      '再申请面试',
      '通过后进入试用',
    ])
  })

  it('考核过程五步', () => {
    const items = section('process')?.blocks.find((block) => block.kind === 'list')
    expect(items?.kind).toBe('list')
    if (items?.kind !== 'list') return
    expect(items.ordered).toBe(true)
    expect(items.items.map((item) => item.name)).toEqual([
      '了解动态',
      '报名生产实习课程',
      '完成期末考',
      '申请面试',
      '试用观察',
    ])
  })

  it('评分规则：期末考六条验收标准与客户验收硬闸门', () => {
    const blocks = section('scoring')?.blocks ?? []
    expect(blocks.find((block) => block.kind === 'list')).toBeUndefined()
    const text = blocks.find((block) => block.kind === 'p')
    expect(text?.kind).toBe('p')
    if (text?.kind !== 'p') return
    expect(text.text).toContain('课程六条验收标准逐条判定')
    expect(text.text).toContain('客户验收（客户原话）是硬闸门')
  })

  it('评估四维度、期末考四步、简历四条、求职信三条', () => {
    const list = (name: string) => {
      const block = section(name)?.blocks.find((item) => item.kind === 'list')
      return block?.kind === 'list' ? block : undefined
    }
    expect(list('evaluation')?.items).toHaveLength(4)
    expect(list('teaching')?.items).toHaveLength(4)
    expect(list('resume')?.items).toHaveLength(4)
    expect(list('cover-letter')?.items).toHaveLength(3)
  })

  it('页面取小节按给定顺序', () => {
    expect(sectionsOf('evaluation', 'scoring').map((item) => item.name)).toEqual([
      'evaluation',
      'scoring',
    ])
    expect(sectionsOf('no-such-section')).toEqual([])
  })
})

const allTexts = (name: string): string[] => {
  const doc = section(name)
  if (!doc) return []
  const texts: string[] = [doc.title]
  for (const block of doc.blocks) {
    switch (block.kind) {
      case 'p':
        texts.push(block.text)
        break
      case 'list':
        for (const item of block.items) {
          if (item.name) texts.push(item.name)
          texts.push(item.detail)
        }
        break
      case 'path':
        for (const stage of block.stages) {
          texts.push(stage.name, stage.description)
        }
        break
      case 'link':
        texts.push(block.lead, block.text, block.url)
        break
    }
  }
  return texts
}

describe.skipIf(!HAS_SITE)('文字与 site 正本一致', () => {
  const source = SITE_SOURCES.map((path) => readFileSync(path, 'utf8')).join('\n')

  it('每个小节的每段文字都能在正本里找到', () => {
    const missing: string[] = []
    for (const doc of sections) {
      for (const text of allTexts(doc.name)) {
        if (!source.includes(text)) missing.push(`${doc.name}: ${text.slice(0, 30)}…`)
      }
    }
    expect(missing).toEqual([])
  })
})
