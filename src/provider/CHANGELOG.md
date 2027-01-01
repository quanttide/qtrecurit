# CHANGELOG

## [Unreleased]

### 变更

- 实习类型只保留「实习」，教学实习废止，旧记录保留可读
- 招聘三模式合并为一条路径：笔试＝生产实习期末考，众包推广为默认题目；`POST /applications` 的 `mode` 只接受「生产实习期末考」，旧值仅历史记录可读

## [0.2.0] - 2026-12-24

### 变更

- 从 `0.2.0-alpha.1` 转正式版：接口契约与存储行为与 `0.2.0-alpha.1` 一致——存储驱动由 quanttide-core 的 `storage` 提供（`file` / `oss`，OSS 经 `QTCLOUD_OSS_*` 接入），仓库内种子数据与同步脚本已移除，岗位数据以对象存储为准。

## [0.2.0-alpha.1] - 2026-12-24

### 新增

- 引入 `quanttide-core`：持久层改用 core 的 `storage`（`file` / `oss` 驱动，OSS 驱动在 `storage/oss` 子包 blank import）；集合仍按快照格式落盘（一个集合一个 `{key}/{collection}.json` 对象），数据形状与对象键不变，已有数据无需迁移；OSS 连接信息经 `QTCLOUD_OSS_*` 读入配置。

### 删除

- 移除仓库内全部种子数据：`seed/assessments.json`、`seed/positions.json` 与种子守卫测试 `internal/api/seed_test.go`；`scripts/sync-provider-data.mjs` 一并删除，岗位数据以对象存储 `oss://qtrecurit-provider/qtrecurit/positions.json` 为准。

### 变更

- `quanttide-auth-toolkit` 升级到 `v0.1.2`（行为不变）。

## [0.1.0-rc.2] - 2026-12-21

### 新增

- `POST /applications` 创建成功后响应新增本人查询凭证：`{"application":{…},"queryToken":"…"}`（申请原字段全保留，不删不改名；`queryToken` 为 32 字节 `crypto/rand` 随机熵的 base64url 字符串，仅在创建响应回显一次，服务端只存 SHA-256 摘要，且只绑定这一条申请）
- 报名者本人查询 `GET /applications/{id}?token=<queryToken>`：带正确凭证无需管理员即可读自己的那一条申请，返回形状与管理员读单条一致；凭证错、缺凭证值、凭证不属于该 id 或 id 不存在，一律回同一个 404（同形同体），不泄露 id 是否存在或凭证是否正确
- 集成测试覆盖：提交得凭证→本人可读、错/空凭证与不存在 id 回同一个 404、无 token 时管理员接口仍 401/403、遍历相邻与变体 id 不可读

### 变更

- 无 `?token=` 参数时 `GET /applications/{id}` 仍走管理员鉴权，`GET /applications` 等内部接口语义不变

## [0.1.0-rc.1] - 2026-12-16

### 新增

- 申请 API：`POST /applications` 公开接收 Lite 申请表单（模式、基本信息、按模式校验的工作计划书，服务端生成 id/status/时间戳并忽略客户端伪造的服务端字段）；内部管理员接口 `GET /applications`（支持 mode/status 过滤）、`GET /applications/{id}`、`PUT /applications/{id}`（只更新审核状态与备注）、`DELETE /applications/{id}`
- 申请契约 `Application` 与按模式使用的 `WorkPlan`；补申请创建/校验/过滤/审核/删除集成测试

### 删除

- 删除考核说明在线读取接口 `GET /assessments`、`GET /assessments/{id}`
- 删除查询凭证体系与候选人自服务：`GET /me`、`PUT /me/position`、`POST /me/records`、`POST/DELETE /candidates/{id}/query-token`；候选人契约删除 `query_token*` 字段，配置移除 `QTRECURIT_QUERY_TOKEN_TTL`
- 候选人详情 `GET /candidates/{id}` 改为管理员鉴权

### 变更

- 阶段晋级：beta.4 → rc.1，Lite 申请表单直接进入 Provider

## [0.1.0-beta.4] - 2026-12-16

### 新增

- 候选人自服务写接口：`PUT /me/position`（凭查询凭证设置/清空目标岗位，岗位不存在返回 404）、`POST /me/records`（提交证据记录，`type`/`title` 必填，`source` 固定「候选人提交」、`status` 固定 `submitted`，`date` 缺省取当天）；响应不回显 `query_token`

## [0.1.0-beta.3] - 2026-12-16

### 新增

- 岗位契约并入广告面字段 `duty` / `salary`：Site 的 `src/site/src/data/positions.ts` 为岗位广告面正本，`scripts/sync-provider-data.mjs` 同步进 `seed/positions.json`（按 id 保留种子里的 `assessment` / `evidence` 元数据），种子守卫与接口测试验收职责与 Site 正本一致

## [0.1.0-beta.2] - 2026-12-16

### 新增

- 岗位只读 API：`GET /positions`、`GET /positions/{id}`——岗位是证据的记账单位，定义考核路径映射（`assessment.mode/direction/sections`）与证据要求清单（`evidence`，按 `Record.type` 对候选人记录，Provider 不判匹配）；种子 `src/provider/seed/positions.json` 为正本，17 个岗位已入库，`assessment` 与 `evidence` 待明确项留空不放假数据
- 候选人档案新增 `position` 字段（目标岗位 id，可空，`PUT` 整条替换）
- `GET /candidates` 支持 `?position=` 按目标岗位过滤（Studio 按岗位看候选人），无命中返回空数组
- `/healthz` 返回 `version`：Dockerfile `ARG VERSION` + 部署 workflow 传镜像 tag，构建时经 ldflags 注入，发布验收回读比对即可确认新版本生效
- 种子守卫测试：positions/assessments 正本的键名、契约形状与考核小节引用（种子手维护，改坏了发布前拦住）
- 契约测试：岗位契约形状（空 evidence 保持 `[]`、空 assessment 保持 `{}`）、候选人目标岗位创建携带与整条替换清空
- `docs/api-references/provider.md` 补岗位契约与匹配语义；验收规则与 README 同步 `/positions` 路由

## [0.1.0-beta.1] - 2026-12-16

### Changed
- 阶段晋级：alpha.3 → beta.1，v0.1 功能面冻结（考评标准只读 API、候选人档案 API、查询凭证生命周期），进入外部验证阶段

## [0.1.0-alpha.3] - 2026-12-16

### 新增

- 查询凭证生命周期：创建时记录签发/过期时间（`QTRECURIT_QUERY_TOKEN_TTL`，默认 90 天），支持 `POST /candidates/{id}/query-token` 重新签发与 `DELETE /candidates/{id}/query-token` 撤销；过期/撤销返回 `401`（`QUERY_TOKEN_EXPIRED` / `QUERY_TOKEN_REVOKED`）
- 普通 `PUT /candidates/{id}` 更新不再覆盖查询凭证生命周期

## [0.1.0-alpha.2] - 2026-12-16

### 新增

- 考核说明 `Section` 契约与 Lite 对齐（`Section / Block / Item / Tier`，块类型 p/list/tiers/link），`GET /assessments`、`GET /assessments/{id}` 直接喂给 Lite 页面；种子由 `scripts/sync-provider-data.mjs` 从 Lite 载荷生成
- 候选人自查询新增 `GET /me`：只凭查询凭证（`Authorization: Bearer`）取自己的档案，响应不带回 `query_token`
- 跨域中间件（`QTRECURIT_CORS_ORIGINS`）：支持 `OPTIONS` 预检与 `Authorization / Content-Type` 允许头；内部写入端点经 qtcloud-auth `/userinfo` 核对 `role=admin`（`QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`），不另立独立 Token
- Terraform 注入 `cors_origins` / `api_base_url`，部署 workflow 不再需要独立管理 Token secret

### 变更

- 移除 `/api/v1` 路径前缀：`/policies`、`/criteria`、`/assessments`、`/candidates`、`/me`
- 查询凭证比较改为常量时间；候选人自查询响应不回显 `query_token`

## [0.1.0-alpha.1] - 2026-12-14

### 新增

- 对象存储驱动（`QTRECURIT_STORE_DRIVER=oss`）：一个集合一个对象，整份读出、整对象覆盖写；对象不存在按空集合起步，鉴权/网络/桶不存在直接报错不降级。凭证走 `QTCLOUD_OSS_*`。
- 补 `Dockerfile`（`CGO_ENABLED=0` 静态构建、非 root、`EXPOSE 8000`）、`manifests/terraform` 的 provider 段（FC 容器 + HTTP 触发器 + 数据桶 `qtrecurit-provider`）与 `deploy-provider.yml`。
- 配置项 `QTRECURIT_STORE_KEY`（对象键前缀），与 `Config{Driver,Path,Key}` 对齐。

## [provider/v0.0.1] - 2026-08-09

### 新增
- Go 服务脚手架：`cmd/server/main.go` 入口 + `internal/` 分层模块（参照 qtadmin provider 模式）
- 基础设施：健康检查（`GET /health`）、配置管理（JSON 文件 + `QTRECURIT_*` 环境变量覆盖）、`log/slog` 日志
- 存储层：`internal/store` — Store 接口 + FileStore（本地 JSON 文件），S3 预留
- 契约先行：`internal/model` 定义候选人档案 schema（评估字段 + 信任字段同构，统一 `records` 记录单元）

#### 考评准则只读 API（透明公开）

- 政策：`GET /api/v1/policies`、`GET /api/v1/policies/{id}`
- 筛选标准：`GET /api/v1/criteria`、`GET /api/v1/criteria/{id}`
- 考核说明：`GET /api/v1/assessments`、`GET /api/v1/assessments/{id}`

#### Candidates 域（候选人档案 API）

- 候选人 CRUD：`GET/POST /api/v1/candidates`、`GET/PUT/DELETE /api/v1/candidates/{id}`（内部写入）
- 候选人查询：创建时自动签发 `query_token`，`GET /api/v1/candidates/{id}` 凭查询凭证（`Authorization: Bearer`）查看自己的档案，凭证缺失或无效返回 `401`

### 测试
- 集成测试（httptest 启动完整 server）：健康检查、标准只读、候选人 CRUD、查询凭证
- 单元测试：Config、Store（FileStore）、Model 契约

### 基础设施
- CI: `.github/workflows/provider.yml`（build + vet + test）
- 使用文档：`docs/usage.md`、`README.md`
