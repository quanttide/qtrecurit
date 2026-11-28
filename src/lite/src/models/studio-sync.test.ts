import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { sectionsOf } from './assessment'

// Studio 的考核载荷是 scripts/sync-studio-data.mjs 从本仓载荷生成的（一份正本两处消费）。
// 这里逐字段比对：只改一边会红——生成脚本之外再上一道锁。
const STUDIO_DATA = resolve(process.cwd(), '../studio/assets/assessment')
const SECTION_NAMES = ['tiers', 'brief', 'process', 'evaluation', 'scoring', 'teaching']

describe('Studio 载荷与 Lite 一致', () => {
  for (const name of SECTION_NAMES) {
    it(`${name}.json 与本仓载荷逐字段相同`, () => {
      const [fromLite] = sectionsOf(name)
      expect(fromLite, `Lite 缺小节 ${name}`).toBeDefined()

      const fromStudio = JSON.parse(
        readFileSync(resolve(STUDIO_DATA, `${name}.json`), 'utf8'),
      )
      expect(fromStudio).toEqual(fromLite)
    })
  }
})
