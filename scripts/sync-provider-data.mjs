#!/usr/bin/env node
// 把两份正本同步成 Provider 的种子数据——一份正本两处消费，用生成代替手抄，避免正文各自漂移：
//   - 考核说明：Lite 载荷（src/lite/data/assessment/*.ts）→ seed/assessments.json
//   - 岗位广告面：Site 岗位正本（src/site/src/data/positions.ts）→ seed/positions.json
//     其中 assessment / evidence 是 Provider 的岗位元数据，同步时按 id 保留种子里的现值。
//
// 用法：
//   node scripts/sync-provider-data.mjs           # 生成/覆盖 src/provider/seed/{assessments,positions}.json
//   node scripts/sync-provider-data.mjs --check    # 只比对不同步就退出码 1
//
// Provider 存储格式是一个集合一个对象：{"records": {"<id>": Record}}。
// 上传到线上数据桶：
//   ossutil cp src/provider/seed/assessments.json oss://qtrecurit-provider/qtrecurit/assessments.json
//   ossutil cp src/provider/seed/positions.json oss://qtrecurit-provider/qtrecurit/positions.json

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const assessmentSourceDir = resolve(root, 'src/lite/data/assessment')
const positionsSourceFile = resolve(root, 'src/site/src/data/positions.ts')
const assessmentSeedFile = resolve(root, 'src/provider/seed/assessments.json')
const positionsSeedFile = resolve(root, 'src/provider/seed/positions.json')

const check = process.argv.includes('--check')

async function buildAssessments() {
  const files = readdirSync(assessmentSourceDir)
    .filter((name) => name.endsWith('.ts'))
    .sort()

  const records = {}
  for (const file of files) {
    const name = file.slice(0, -3)
    const mod = await import(pathToFileURL(resolve(assessmentSourceDir, file)).href)
    const doc = mod.default
    if (!doc || doc.name !== name) {
      throw new Error(`载荷 ${file} 的 name 对不上文件名（${doc && doc.name}）`)
    }
    records[name] = doc
  }

  return { json: `${JSON.stringify({ records }, null, 2)}\n`, count: files.length }
}

function readExistingRecords(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).records ?? {}
  } catch {
    return {}
  }
}

async function buildPositions() {
  const mod = await import(pathToFileURL(positionsSourceFile).href)
  const positions = mod.positions ?? []
  if (positions.length === 0) {
    throw new Error(`${positionsSourceFile} 没有岗位`)
  }

  // Provider 专属字段（考核映射 / 证据要求）留在种子里手维护，广告面字段以 site 为正本
  const existing = readExistingRecords(positionsSeedFile)
  const records = {}
  for (const p of positions) {
    if (!p.id) throw new Error(`岗位「${p.name}」缺 id`)
    if (records[p.id]) throw new Error(`岗位 id 重复：${p.id}`)
    if (!p.employerId) throw new Error(`岗位「${p.name}」缺 employerId`)
    const meta = existing[p.id] ?? {}
    records[p.id] = {
      id: p.id,
      name: p.name,
      employer: p.employerId,
      employment: p.employment,
      category: p.category,
      duty: p.duty,
      ...(p.salary ? { salary: p.salary } : {}),
      assessment: meta.assessment ?? {},
      evidence: meta.evidence ?? [],
    }
  }

  const sorted = Object.fromEntries(
    Object.keys(records)
      .sort()
      .map((key) => [key, records[key]]),
  )
  return { json: `${JSON.stringify({ records: sorted }, null, 2)}\n`, count: positions.length }
}

const targets = [
  { file: assessmentSeedFile, built: await buildAssessments(), label: '考核', source: 'Lite' },
  { file: positionsSeedFile, built: await buildPositions(), label: '岗位', source: 'Site' },
]

if (check) {
  let stale = 0
  for (const { file, built, label, source } of targets) {
    let current = ''
    try {
      current = readFileSync(file, 'utf8')
    } catch {
      console.error(`缺 ${file}`)
      stale++
      continue
    }
    if (current !== built.json) {
      console.error(`${file} 与${source}正本不同步，跑 node scripts/sync-provider-data.mjs`)
      stale++
    }
  }
  if (stale > 0) process.exit(1)
  console.log('Provider 种子与正本一致')
} else {
  for (const { file, built, label, source } of targets) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, built.json)
    console.log(`→ ${file.slice(root.length + 1)}（${built.count} 条${label}，源：${source}）`)
  }
}
