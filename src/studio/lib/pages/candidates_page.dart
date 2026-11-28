import 'package:flutter/material.dart';

/// 候选人：考核者看「谁在哪一级、评分到哪一档」，是 Studio 的主语、Lite 没有的那面。
/// 第一版只服务量潮，数据等 Provider 接通；当前只留空态，不放假数据。
class CandidatesPage extends StatelessWidget {
  const CandidatesPage({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.people_outline, size: 40, color: theme.colorScheme.outline),
            const SizedBox(height: 12),
            Text(
              '候选人档案待接入——Provider 接通后，这里看谁在哪一级、走到哪一步、评分四项到哪一档。',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium,
            ),
          ],
        ),
      ),
    );
  }
}
