import 'package:flutter_test/flutter_test.dart';
import 'package:qtrecurit_studio/data/assessment_data.dart';
import 'package:qtrecurit_studio/models/assessment.dart';

/// 冒烟 + 结构：JSON 是从 Lite 载荷生成的，这里验的是 Dart 侧能不能正确解析出结构。
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('考核载荷', () {
    test('六节按 site 顺序全部解析，文件名与 name 一致', () async {
      final sections = await loadSections();
      expect(sections.map((s) => s.name).toList(), sectionOrder);
      expect(sections.map((s) => s.title), contains('三级漏斗'));
      expect(sections.map((s) => s.title), contains('评分规则'));
    });

    test('漏斗三级且归属主体对', () async {
      final sections = await loadSections();
      final flow = sections
          .firstWhere((s) => s.name == 'tiers')
          .blocks
          .whereType<TierFlow>()
          .first;
      expect(flow.tiers.map((t) => t.name), ['正式考核', '教学实习', '学员']);
      expect(flow.tiers.map((t) => t.owner),
          ['量潮科技正式实习', '量潮实训基地', '量潮课堂']);
    });

    test('考核过程五步', () async {
      final sections = await loadSections();
      final list = sections
          .firstWhere((s) => s.name == 'process')
          .blocks
          .whereType<BlockList>()
          .first;
      expect(list.ordered, isTrue);
      expect(list.items.map((i) => i.name),
          ['了解动态', '选定方向', '申请课题', '提交成果', '甲方评估']);
    });

    test('评分四项，只有第四项是必须通过的闸门', () async {
      final sections = await loadSections();
      final list = sections
          .firstWhere((s) => s.name == 'scoring')
          .blocks
          .whereType<BlockList>()
          .first;
      expect(list.items.map((i) => i.name),
          ['客户支付金额', '复盘质量', '协作过程', '审议结果']);
      expect(list.items.where((i) => i.gate).length, 1);
      expect(list.items.last.gate, isTrue);
    });

    test('教学实习五步', () async {
      final sections = await loadSections();
      final list = sections
          .firstWhere((s) => s.name == 'teaching')
          .blocks
          .whereType<BlockList>()
          .first;
      expect(list.items.length, 5);
    });
  });
}
