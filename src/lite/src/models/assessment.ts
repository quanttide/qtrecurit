// 考核契约：静态数据先行，页面只认本形状；Provider 接通后换数据源，页面不动
// 正本是 site 的考核页与报名页（src/site/src/pages/Assessment.tsx、Application.tsx）：
// 这里只搬文字、不改写，字段逐条对回站内小节，不自创结构

// 四级漏斗的一级（考核页「四级漏斗」）
export interface Tier {
  name: string
  owner: string
  description: string
}

// 列表项（考核页与报名页的 <li>）：name 有则原样加粗再接全角冒号（如「了解动态：」），
// 无则整句就是 detail（简历要求、求职信要求、心态清单）；
// gate 标评分规则第四项——必须通过的闸门，不设档位
export interface Item {
  name?: string
  detail: string
  gate?: boolean
}

// 小节内的一个块，按 site 里出现的顺序排
export type Block =
  // 正文段（site 的 <p>）
  | { kind: 'p'; text: string }
  // 列表（site 的 <ol> / <ul>）
  | { kind: 'list'; ordered: boolean; items: Item[] }
  // 四级漏斗卡片流（site 的 .tier-flow）
  | { kind: 'tiers'; tiers: Tier[] }
  // 段末外链句（报名页的公众号文章）
  | { kind: 'link'; lead: string; text: string; url: string }

// 小节：site 考核页/报名页的一个标题段落组，name 兼文件名与语义键
export interface Section {
  name: string
  title: string
  blocks: Block[]
}

// 考核内容库：data/assessment/ 静态载荷，一个文件一个小节
const sectionModules = import.meta.glob<Section>('/data/assessment/*.ts', {
  eager: true,
  import: 'default',
})

function nameOf(path: string): string | null {
  if (!path.startsWith('/data/assessment/') || !path.endsWith('.ts')) return null
  return path.slice('/data/assessment/'.length, -3)
}

// name 与文件名不一致的载荷会被过滤掉（载入丢段由测试兜住）
export const sections: Section[] = Object.entries(sectionModules)
  .map(([path, doc]) => (nameOf(path) === doc.name ? doc : null))
  .filter((item): item is Section => item !== null)
  .sort((a, b) => a.name.localeCompare(b.name))

export function section(name: string): Section | undefined {
  return sections.find((item) => item.name === name)
}

// 按给定顺序取小节，页面用它排版；缺文件时该页少一段，由测试兜住
export function sectionsOf(...names: string[]): Section[] {
  return names
    .map((name) => section(name))
    .filter((item): item is Section => item !== undefined)
}
