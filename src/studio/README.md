# qtrecurit Studio

量潮招聘工作台——**企业/招聘者工作台**，第一版只服务量潮自己（dogfooding）。与求职者端 Lite 是同一套数据的两个视角：Studio 看考核者怎么看候选人，Lite 看候选人看自己，字段同构、权限不同。

## 状态

v0.2.0 上线（只读两页：考核标准、候选人空态）。原「候选人透明窗口」实现（凭证查询、评估记录、信任记录、授权管理五页）已于 2026-10-30 整套作废并移除，历史见 git 记录；线上那版作废实现由 v0.2.0 覆盖。

## 定位

- **考核者视角**：只回答「我们要怎么考核」——考核标准、考核过程、考核判断的工作台
- 边界：不碰人事其他职能，绩效归 qtcloud-human；不做多租户，只服务量潮自己
- 接 Provider（Go）的 API，不自建数据层；Provider 已上线（v0.1.0-beta.1，网关 `https://api.quanttide.com/qtrecurit`），Studio 尚未接入，当前数据为静态载荷

## 结构

```
assets/assessment/          # 考核载荷（JSON，由 scripts/sync-studio-data.mjs 从 Lite 生成，不手改）
lib/
├── models/assessment.dart    # 考核契约 Section / Block / Item / Tier，与 Lite 的 TS 契约同名同字段
├── data/assessment_data.dart # 按 site 顺序载入六节
├── pages/standard_page.dart  # 页签一：考核标准（漏斗 / 题目 / 五步 / 评估 / 评分 / 教学实习）
├── pages/candidates_page.dart# 页签二：候选人（空态，不放假数据）
└── main.dart                 # 外壳：MaterialApp + NavigationBar 两页签
test/assessment_test.dart     # 解析与结构冒烟（漏斗三级、五步、评分四项含闸门）
```

## 数据面

契约静态先行：页面只认 `models/assessment.dart` 的 `Section` 形状。**载荷只有一份正本**——site 考核页 → `src/lite/data/assessment/*.ts`（已由 Lite 的测试逐句比对正本），再由脚本生成本仓 JSON：

```bash
node scripts/sync-studio-data.mjs          # 改了 Lite 载荷后生成
node scripts/sync-studio-data.mjs --check   # 只比对，不同步退出码 1
```

Lite 侧另有测试把这批 JSON 与自身载荷逐字段比对，改一边不改另一边会红。Provider 接通后换 API，页面不动。

## 技术约定

Flutter（含 web 产物，pubspec.lock 入库、构建产物忽略）。

## 发布

```bash
flutter pub get && flutter analyze && flutter test && flutter build web --release
```

版本三件套同号（`pubspec.yaml` version = CHANGELOG 顶条 = tag），推送 `studio/vX.Y.Z` 触发 `.github/workflows/deploy-studio.yml`（flutter build web → ossutil 分缓存上传 → 刷新 CDN）。部署参数走仓库变量 `OSS_BUCKET_STUDIO` / `CDN_DOMAIN_STUDIO`，CDN 与证书见 `manifests/terraform/README.md`。

## 待接

- 候选人列表与档案详情：接已上线的 Provider（`/candidates`、`/me`、`/positions`）后，写评估记录与审议结论
- 考核标准保持只读，文字正本在 site 考核页，不在此改写
