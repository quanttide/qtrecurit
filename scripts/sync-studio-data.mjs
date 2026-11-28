#!/usr/bin/env node
// 把 Lite 的考核载荷同步成 Studio 的 JSON 资产——一份正本（site 考核页 → Lite 的
// data/assessment）两处消费，用生成代替手抄，避免两份中文正文各自漂移。
//
// 用法：
//   node scripts/sync-studio-data.mjs           # 生成/覆盖 src/studio/assets/assessment/*.json
//   node scripts/sync-studio-data.mjs --check    # 只比对不同步就退出码 1（测试用）
//
// 改了 src/lite/data/assessment 后跑一次；Studio 侧不手改这些 JSON。

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'src/studio/assets/assessment')

// Studio 只搬考核者视角那几节：漏斗、题目、五步、评估维度、评分规则、教学实习。
// 候选人侧的（心态、支持资源、预期、投递材料）留在 Lite。
const SECTIONS = ['tiers', 'brief', 'process', 'evaluation', 'scoring', 'teaching']

const check = process.argv.includes('--check')
let stale = 0

mkdirSync(outDir, { recursive: true })

for (const name of SECTIONS) {
  const source = resolve(root, `src/lite/data/assessment/${name}.ts`)
  const mod = await import(pathToFileURL(source).href)
  const doc = mod.default
  if (!doc || doc.name !== name) {
    throw new Error(`载荷 ${name} 的 name 对不上文件名（${doc && doc.name}）`)
  }

  const json = `${JSON.stringify(doc, null, 2)}\n`
  const target = resolve(outDir, `${name}.json`)

  if (check) {
    let current = ''
    try {
      current = readFileSync(target, 'utf8')
    } catch {
      console.error(`缺 ${target}`)
      stale++
      continue
    }
    if (current !== json) {
      console.error(`不同步 ${name}.json`)
      stale++
    }
    continue
  }

  writeFileSync(target, json)
  console.log(`→ src/studio/assets/assessment/${name}.json`)
}

if (check && stale > 0) {
  console.error(`\n${stale} 个文件与 Lite 载荷不同步，跑 node scripts/sync-studio-data.mjs`)
  process.exit(1)
}
if (check) console.log('Studio 载荷与 Lite 一致')
