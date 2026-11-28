// 考核契约：与 src/lite/src/models/assessment.ts 同名同字段——一份正本（site 考核页）
// 两处消费，Lite 是候选人视角、Studio 是考核者视角。
// 载荷由 scripts/sync-studio-data.mjs 从 src/lite/data/assessment 生成到
// assets/assessment/*.json，不手改 JSON、不在此写文案。

/// 三级漏斗的一级（考核页「三级漏斗」）
class Tier {
  const Tier({required this.name, required this.owner, required this.description});

  final String name;
  final String owner;
  final String description;

  factory Tier.fromJson(Map<String, dynamic> json) => Tier(
        name: json['name'] as String,
        owner: json['owner'] as String,
        description: json['description'] as String,
      );
}

/// 列表项（考核页的 `<li>`）：name 有则加粗后接全角冒号；gate 标评分规则第四项闸门
class Item {
  const Item({this.name, required this.detail, this.gate = false});

  final String? name;
  final String detail;
  final bool gate;

  factory Item.fromJson(Map<String, dynamic> json) => Item(
        name: json['name'] as String?,
        detail: json['detail'] as String,
        gate: json['gate'] as bool? ?? false,
      );
}

/// 小节内的一个块，按 site 出现顺序排；四种形态对应站里的 `<p>` / `<ol>` / `<ul>` / 漏斗卡片
sealed class Block {
  const Block();

  factory Block.fromJson(Map<String, dynamic> json) {
    switch (json['kind'] as String) {
      case 'p':
        return Paragraph(text: json['text'] as String);
      case 'list':
        return BlockList(
          ordered: json['ordered'] as bool,
          items: (json['items'] as List<dynamic>)
              .map((e) => Item.fromJson(e as Map<String, dynamic>))
              .toList(),
        );
      case 'tiers':
        return TierFlow(
          tiers: (json['tiers'] as List<dynamic>)
              .map((e) => Tier.fromJson(e as Map<String, dynamic>))
              .toList(),
        );
      case 'link':
        return LinkBlock(
          lead: json['lead'] as String,
          text: json['text'] as String,
          url: json['url'] as String,
        );
      default:
        throw FormatException('未知块类型: ${json['kind']}');
    }
  }
}

class Paragraph extends Block {
  const Paragraph({required this.text});
  final String text;
}

class BlockList extends Block {
  const BlockList({required this.ordered, required this.items});
  final bool ordered;
  final List<Item> items;
}

class TierFlow extends Block {
  const TierFlow({required this.tiers});
  final List<Tier> tiers;
}

class LinkBlock extends Block {
  const LinkBlock({required this.lead, required this.text, required this.url});
  final String lead;
  final String text;
  final String url;
}

/// 小节：site 考核页的一个标题段落组，name 兼文件名与语义键
class Section {
  const Section({required this.name, required this.title, required this.blocks});

  final String name;
  final String title;
  final List<Block> blocks;

  factory Section.fromJson(Map<String, dynamic> json) => Section(
        name: json['name'] as String,
        title: json['title'] as String,
        blocks: (json['blocks'] as List<dynamic>)
            .map((e) => Block.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}
