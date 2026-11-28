import { Fragment } from 'react'
import type { Block, Item, Section } from '../models/assessment'

// 列表项：name 有则按 site 原样加粗后接全角冒号，无则整句就是 detail
function ListItem({ item }: { item: Item }) {
  return (
    <li className={item.gate ? 'itemGate' : undefined}>
      {item.name && (
        <>
          <strong>{item.name}</strong>：
        </>
      )}
      {item.detail}
    </li>
  )
}

function List({ block }: { block: Extract<Block, { kind: 'list' }> }) {
  const items = block.items.map((item, index) => <ListItem key={index} item={item} />)
  return block.ordered ? <ol>{items}</ol> : <ul>{items}</ul>
}

// 三级漏斗：卡片之间是 site 的「不过 ↓」降级标注
function TierFlow({ block }: { block: Extract<Block, { kind: 'tiers' }> }) {
  return (
    <div className="tierFlow">
      {block.tiers.map((tier, index) => (
        <Fragment key={tier.name}>
          {index > 0 && (
            <div className="tierLink">
              不过
              <br />↓
            </div>
          )}
          <div className="tierStep">
            <h4>{tier.name}</h4>
            <p className="tierOwner">{tier.owner}</p>
            <p>{tier.description}</p>
          </div>
        </Fragment>
      ))}
    </div>
  )
}

// 一个块：site 里的 <p> / <ol> / <ul> / 三级漏斗 / 段末外链，逐块照搬
function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'p':
      return <p>{block.text}</p>
    case 'list':
      return <List block={block} />
    case 'tiers':
      return <TierFlow block={block} />
    case 'link':
      return (
        <p>
          {block.lead}
          <a href={block.url}>{block.text}</a>
        </p>
      )
  }
}

// 一个小节 = 标题 + 若干块，标题用 site 的 h2/h3 原文
function SectionView({ section }: { section: Section }) {
  return (
    <section className="section">
      <h2>{section.title}</h2>
      {section.blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </section>
  )
}

export default SectionView
