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

  it('四级漏斗四级，顺序按 site', () => {
    const tiers = section('tiers')
    expect(tiers).toBeDefined()
    const flow = tiers?.blocks.find((block) => block.kind === 'tiers')
    expect(flow?.kind).toBe('tiers')
    if (flow?.kind !== 'tiers') return
    expect(flow.tiers.map((tier) => tier.name)).toEqual(['标准模式', '众包模式', '课堂模式', '学员'])
    expect(flow.tiers.map((tier) => tier.owner)).toEqual([
      '量潮科技',
      '量潮科技 / 量潮实训基地',
      '量潮实训基地',
      '量潮课堂',
    ])
  })

  it('考核过程五步', () => {
    const items = section('process')?.blocks.find((block) => block.kind === 'list')
    expect(items?.kind).toBe('list')
    if (items?.kind !== 'list') return
    expect(items.ordered).toBe(true)
    expect(items.items.map((item) => item.name)).toEqual([
      '了解动态',
      '选定方向',
      '申请课题',
      '提交成果',
      '甲方评估',
    ])
  })

  it('评分四项，只有第四项是必须通过的闸门', () => {
    const items = section('scoring')?.blocks.find((block) => block.kind === 'list')
    expect(items?.kind).toBe('list')
    if (items?.kind !== 'list') return
    expect(items.items.map((item) => item.name)).toEqual([
      '客户支付金额',
      '复盘质量',
      '协作过程',
      '审议结果',
    ])
    expect(items.items.filter((item) => item.gate)).toHaveLength(1)
    expect(items.items[3].gate).toBe(true)
  })

  it('评估四维度、课堂模式五步、简历四条、求职信三条', () => {
    const list = (name: string) => {
      const block = section(name)?.blocks.find((item) => item.kind === 'list')
      return block?.kind === 'list' ? block : undefined
    }
    expect(list('evaluation')?.items).toHaveLength(4)
    expect(list('teaching')?.items).toHaveLength(5)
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
      case 'tiers':
        for (const tier of block.tiers) {
          texts.push(tier.name, tier.owner, tier.description)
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
