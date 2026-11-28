import 'package:flutter/material.dart';

import '../data/assessment_data.dart';
import '../models/assessment.dart';

/// 考核标准：考核者看「我按什么判」——与 Lite 的考核台同一份载荷，只是视角反过来。
/// 只读；Provider 接通后这里不改结构，只换数据源。
class StandardPage extends StatelessWidget {
  const StandardPage({super.key});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Section>>(
      future: loadSections(),
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Center(child: Text('考核标准载入失败：${snapshot.error}'));
        }
        if (!snapshot.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        return ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          children: [
            for (final section in snapshot.data!) ...[
              _SectionView(section: section),
              const SizedBox(height: 24),
            ],
          ],
        );
      },
    );
  }
}

class _SectionView extends StatelessWidget {
  const _SectionView({required this.section});

  final Section section;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(section.title, style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 12),
        for (final block in section.blocks) _BlockView(block: block),
      ],
    );
  }
}

class _BlockView extends StatelessWidget {
  const _BlockView({required this.block});

  final Block block;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    switch (block) {
      case Paragraph(:final text):
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Text(text, style: theme.textTheme.bodyMedium),
        );
      case BlockList(:final ordered, :final items):
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i < items.length; i++)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: _ItemRow(
                  ordered: ordered,
                  index: i + 1,
                  item: items[i],
                ),
              ),
          ],
        );
      case TierFlow(:final tiers):
        return Column(
          children: [
            for (var i = 0; i < tiers.length; i++) ...[
              if (i > 0) const _TierFallback(),
              _TierCard(tier: tiers[i]),
            ],
          ],
        );
      case LinkBlock(:final lead, :final text, :final url):
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Text('$lead$text\n$url', style: theme.textTheme.bodyMedium),
        );
    }
  }
}

/// 列表项：gate（评分规则第四项闸门）用强调底色标出来，不另造文案
class _ItemRow extends StatelessWidget {
  const _ItemRow({required this.ordered, required this.index, required this.item});

  final bool ordered;
  final int index;
  final Item item;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final body = Text.rich(
      TextSpan(
        children: [
          if (item.name != null)
            TextSpan(
              text: '${item.name}：',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
          TextSpan(text: item.detail),
        ],
      ),
      style: theme.textTheme.bodyMedium,
    );

    final row = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (ordered)
          SizedBox(
            width: 24,
            child: Text('$index.', style: theme.textTheme.bodyMedium),
          )
        else
          const SizedBox(
            width: 24,
            child: Text('•', style: TextStyle(fontSize: 16)),
          ),
        Expanded(child: body),
      ],
    );

    if (!item.gate) return row;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.primaryContainer,
        borderRadius: BorderRadius.circular(6),
        border: Border(
          left: BorderSide(color: theme.colorScheme.primary, width: 3),
        ),
      ),
      child: row,
    );
  }
}

class _TierCard extends StatelessWidget {
  const _TierCard({required this.tier});

  final Tier tier;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerLow,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: theme.colorScheme.outlineVariant),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(tier.name, style: theme.textTheme.titleSmall),
          const SizedBox(height: 4),
          Text(
            tier.owner,
            style: theme.textTheme.labelSmall?.copyWith(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          Text(tier.description, style: theme.textTheme.bodySmall),
        ],
      ),
    );
  }
}

/// 上一级不过淘汰到下一级——文字取自考核页
class _TierFallback extends StatelessWidget {
  const _TierFallback();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Text(
        '不过\n↓',
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.labelSmall,
      ),
    );
  }
}
