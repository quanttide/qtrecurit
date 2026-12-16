#!/usr/bin/env node
// 把 Lite 的考核载荷同步成 Provider 的考核说明种子数据——一份正本（site 考核页 → Lite 的
// data/assessment）两处消费，用生成代替手抄，避免两份中文正文各自漂移。
//
// 用法：
//   node scripts/sync-provider-data.mjs           # 生成/覆盖 src/provider/seed/assessments.json
//   node scripts/sync-provider-data.mjs --check    # 只比对不同步就退出码 1
//
// Provider 存储格式是一个集合一个对象：{"records": {"<section.name>": Section}}。
// 上传到线上数据桶：ossutil cp src/provider/seed/assessments.json oss://qtrecurit-provider/qtrecurit/assessments.json

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = resolve(root, 'src/lite/data/assessment')
const outFile = resolve(root, 'src/provider/seed/assessments.json')

const check = process.argv.includes('--check')

const files = readdirSync(sourceDir)
  .filter((name) => name.endsWith('.ts'))
  .sort()

const records = {}
for (const file of files) {
  const name = file.slice(0, -3)
  const mod = await import(pathToFileURL(resolve(sourceDir, file)).href)
  const doc = mod.default
  if (!doc || doc.name !== name) {
    throw new Error(`载荷 ${file} 的 name 对不上文件名（${doc && doc.name}）`)
  }
  records[name] = doc
}

const payload = `${JSON.stringify({ records }, null, 2)}\n`

if (check) {
  let current = ''
  try {
    current = readFileSync(outFile, 'utf8')
  } catch {
    console.error(`缺 ${outFile}`)
    process.exit(1)
  }
  if (current !== payload) {
    console.error('src/provider/seed/assessments.json 与 Lite 载荷不同步，跑 node scripts/sync-provider-data.mjs')
    process.exit(1)
  }
  console.log('Provider 考核种子与 Lite 一致')
} else {
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, payload)
  console.log(`→ src/provider/seed/assessments.json（${files.length} 个小节）`)
}
