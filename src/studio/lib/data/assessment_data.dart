import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

import '../models/assessment.dart';

/// 考核标准的节次顺序，与 site 考核页一致（一条路径 → 题目 → 五步 → 评估 → 评分 → 笔试期末考）
const List<String> sectionOrder = [
  'tiers',
  'brief',
  'process',
  'evaluation',
  'scoring',
  'teaching',
];

/// 载入考核标准；JSON 由 scripts/sync-studio-data.mjs 从 Lite 载荷生成
Future<List<Section>> loadSections() async {
  final sections = <Section>[];
  for (final name in sectionOrder) {
    final raw = await rootBundle.loadString('assets/assessment/$name.json');
    sections.add(Section.fromJson(jsonDecode(raw) as Map<String, dynamic>));
  }
  return sections;
}
