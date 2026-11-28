# Changelog

## [studio/v0.2.0] - 2026-11-28

### 新增

- 从空壳重建为考核者工作台：页签两页——考核标准（三级漏斗、题目、考核过程五步、评估四维度、评分四项含闸门、教学实习五步）与候选人空态；MaterialApp + NavigationBar 外壳，品牌色沿用量潮 #4F46E5
- 考核契约 `Section / Block / Item / Tier`，与 `src/lite` 的 TS 契约同名同字段；载荷 `assets/assessment/*.json` 由 `scripts/sync-studio-data.mjs` 从 Lite 生成，不手改
- 测试 `test/assessment_test.dart`：六节解析、漏斗三级、五步、评分四项且只有第四项是闸门

### 变更

- Studio 重定位为企业/招聘者工作台（第一版只服务量潮），原候选人透明窗口五页实现整套移除；求职者端归 Lite，公开门户是 Site
- `pubspec.yaml` 声明的 `assets/mock/recommendations.json` 已随五页实现删除而失效，改为 `assets/assessment/`——原状态下 `flutter build web` 起不来
- 改名一次改全：`web/index.html` 标题与 description、`web/manifest.json` 由「量潮招聘 / 结构化推荐信」改为「量潮招聘工作台 / 考核标准与候选人档案」（旧串 0 残留）
- 线上 2026-08-09 发的那版作废「候选人透明窗口」由本版覆盖

## [studio/v0.1.0] - 2026-08-09

### 新增
- Flutter 工程初始化（`flutter create` 全平台，org `com.quanttide`），对齐 qtdata studio 模式
- 品牌化入口：应用名「量潮招聘」，主题色对齐量潮品牌（#4F46E5 / #F1F5F9）
- 占位首页与冒烟测试
