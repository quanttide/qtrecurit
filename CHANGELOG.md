# Changelog

## [Unreleased]

### Added

- Provider 移除仓库内种子数据并引入 quanttide-core / quanttide-auth 库：存储驱动改用 core 的 storage（`file` / `oss`，OSS 经 `QTCLOUD_OSS_*` 接入），集合仍按快照格式落盘无需迁移；种子文件与同步脚本删除，岗位数据以对象存储为准（provider v0.2.0）
- Lite 落地人才端原型（`data/roadmap/qtrecurit/prototype-talent.html`）：底部页签改为应聘 / 履历 / 设置，应聘页展示投递资格、能力画像、匹配岗位与岗位详情弹层，履历页展示成果时间线，设置页展示连接状态与开关；数据为原型样例（`models/talent.ts`）；申请表与我的改为压入页（`/apply`、`/mine`）；投递进入申请表并预填具体岗位（lite v0.2.0-alpha.3）
- Provider 新增申请 API 并可直接接收 Lite 申请表单：`POST /applications` 公开提交，内部管理员接口 `GET/PUT/DELETE /applications` 与 `GET /applications/{id}`；删除考核说明读取与查询凭证/候选人自服务旧接口，候选人详情改管理员鉴权（provider v0.1.0-rc.1）
- Lite 申请页改为考核模式选择纯表单工具，生成/复制/重置报名邮件；底部页签收拢为申请 / 我的，删除考核台与岗位页签（lite v0.2.0-alpha.1）
- Lite 考核页签改为候选人考核系统：凭查询凭证接入，展示目标岗位、考核路径、证据覆盖与缺口、我的记录与下一步；补齐 `PUT /me/position`、`POST /me/records` 候选人自服务写接口并接入 Lite（选择/更换目标岗位、缺失证据提交记录）
- Lite 新增「岗位」页签（底部最左）：从 Provider `GET /positions` 读取在招岗位并按雇主分组；Site 岗位正本（补 `id`）经 `scripts/sync-provider-data.mjs` 同步到 Provider 种子（含 `duty` / `salary` 广告面字段，保留 `assessment` / `evidence`）并上传 `oss://qtrecurit-provider/qtrecurit/positions.json`，网关补 `/qtrecurit/positions` 两条路由
- 招聘官网考核页改为三级漏斗（标准模式 / 众包模式 / 课堂模式），新增众包模式并将教学实习改称课堂模式，删除学员一级；`src/lite` 考核台同步

- 新增 `src/lite` 求职者端（v0 静态考核台）：页签三页（考核台/评分/我的）与压入三页（考核过程/教学实习/投递材料），内容取自 site 考核页与报名页并由测试逐句比对；契约静态先行，暂不接服务端
- Studio 重建为考核者工作台并发布 v0.2.0：考核标准与候选人空态两页，契约与 Lite 同名同字段，载荷由 `scripts/sync-studio-data.mjs` 从 Lite 生成、Lite 侧测试逐字段兜底；线上 8 月那版作废「候选人透明窗口」被覆盖
- lite 发布链路首次铺通：`manifests/terraform/lite.tf`（桶 `qtrecurit-lite`）+ `.github/workflows/deploy-lite.yml`（`lite/*` tag 触发）+ `scripts/configure-lite-cdn.sh`（证书与 DNS）+ 仓库变量 `OSS_BUCKET_LITE`/`CDN_DOMAIN_LITE`，域名 `lite.recurit.quanttide.com`；studio 证书 11-10 到期致 HTTPS 打不开，重跑 `configure-studio-cdn.sh` 修复

### Changed

- 课堂模式重写：任选一个课程，完成一个完整的作品，即可有机会选拔为班委，带领其他人一起学习；作品提交入口 recurit@quanttide.cn；审议者改为对应班级的代表大会；不提内部制度沿革，`src/lite` 考核台与 `src/studio` 资产同步

### Removed

- 退役 Lite 岗位页端到端测试（该页签已随人才端改版撤掉）
- Studio 移除「候选人透明窗口」整套实现（凭证查询/推荐信/评估记录/信任记录/授权管理五页，含 lib/、test/、docs/ 规划与 mock 数据）——该设计已判过时；Studio 改为企业/招聘者工作台，第一版只服务量潮自己，Flutter 脚手架保留
- 三篇商业化文档（BRD/服务设计/多租户架构）顶部标注暂缓：暂时不考虑商业模式，多租户形态一并暂缓，多租户后端路线不再作数
- CLI README 与 roadmap 删除指向三篇商业文档的「商业化设计链」引用，定位改为 Provider 后端本体 + Site 门户 + Studio/Lite 两端待建
- CLI 停用邮件驱动招聘流程：移除 access 域四命令（问卷/邀请/笔试/面试）、模板系统与 cache 命令，保留 report/refer/inbox sync（详见 src/cli/CHANGELOG.md）

### Fixed

- 从 Word 简历 MIME 类型补齐缺失的 `.doc` 或 `.docx` 文件扩展名。

### Docs

- 课题考试系统规划（ROADMAP / TODO）迁入 provider plan：移除根与各 scope 的本地 `ROADMAP.md` / `TODO.md`，接口参考与 dev-guide 的实现进度改为指向 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope <scope>`）
- 过时状态清理：CLI README/roadmap「两端待建」→ Studio/Lite 已上线；Studio README「Provider 未上线」→ Provider v0.1.0-beta.1 已上线（未接的是 Studio）；Provider README 存储驱动改为 `file` / `oss`（`s3` 别名）；version.go 默认值改 `dev`（发布版本由 Dockerfile ldflags 注入镜像 tag）；criterion 注释改指 API 参考文档；provider API 参考错误示例改 `NOT_FOUND`
- Site 文档按现行门户改写：README 与 `doc/index.md` 对齐六路由页面与雇主主语；`docs/dev-guide/roadmap.md` 去掉暂缓的多租户计划与悬空引用；`doc/screens/` 三篇标注暂缓
- terraform README 补齐 provider（`fc.tf`）、修正 Studio 为考核者工作台、删除悬空 `deploy-parameters.md` 引用；AGENTS.md 标签格式补全各组件前缀

## [0.1.0-beta.4] - 2026-08-25

### Fixed

- 修复版本号不匹配问题（Cargo.toml 与 tag）

## [0.1.0-beta.3] - 2026-08-25

### Refactor

- 移除发送日志写入，信息直接打印到控制台
- 模板目录移至 src/cli/templates/，与源码同级
- 使用 include_str! 编译时嵌入模板，移除运行时文件加载

## [0.1.0-beta.2] - 2026-08-25

### Fixed

- survey 默认直接发送邮件，不再只创建草稿
- 发送后自动标注已读（移除 UNREAD 标签）
- 修复验证匹配逻辑（triage 响应不含 to 字段）
- 修复投递邮件搜索（支持 name <email> 格式）
- 添加 CHANGELOG 验证脚本

## [0.1.0-beta.1] - 2026-08-25

### Features

- 发送问卷邮件后自动验证结果
- 自动归档候选人投递邮件到「已发送问卷」文件夹
- 支持文件夹 ID 缓存（`cache refresh-folder-id`/`show-folder-id`/`clear-folder-id`）

### Docs

- 简化用户指南，与工作手册形成差异化
- 更新验证说明

## [0.1.0-alpha.4] - 2026-08-24

### Features

- 初始版本，支持发送准入问卷邮件
