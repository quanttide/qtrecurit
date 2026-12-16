# Provider 验收规则

本规则用于 qtrecurit provider 的改动验收：契约、鉴权、网关、数据、发布五面都过，才算可交付。任一项不通过即打回，不带病发布。

## 1. 契约验收

- 路由不带 `/api/v1` 之类版本前缀：`/healthz`、`/policies`、`/policies/{id}`、`/criteria`、`/criteria/{id}`、`/assessments`、`/assessments/{id}`、`/positions`、`/positions/{id}`、`/candidates`、`/candidates/{id}`、`/me`、`/me/position`、`/me/records`。
- `GET /assessments` 返回 `Section[]`，形状与 `src/lite/src/models/assessment.ts` 一致：`Section / Block / Item / Tier`，块类型 `p / list / tiers / link`。
- `GET /assessments/{id}` 的 `id` 即 `section.name`（如 `tiers`、`scoring`）。
- `GET /me` 只凭 `Authorization: Bearer <query_token>` 返回候选人档案，不需要候选人 id。
- 候选人自查询响应不回显 `query_token`。
- 查询凭证有生命周期：创建时记录签发/过期时间，支持重新签发与撤销；过期/撤销返回 `401`（`QUERY_TOKEN_EXPIRED` / `QUERY_TOKEN_REVOKED`）。
- `GET /candidates/{id}` 必须校验凭证与候选人 id 绑定一致，不能用甲的凭证查乙的档案。
- 错误体统一为 `{"error":{"code":"...","message":"..."}}`；身份云错误沿用 toolkit 的 `token_revoked` / `token_expired` / `authorization_required` / `auth_upstream_unavailable`。

## 2. 鉴权验收

- 内部写入端点（`GET/POST /candidates`、`PUT/DELETE /candidates/{id}`）经 qtcloud-auth `/userinfo` 核对 `role=admin`；缺失或无效凭据 `401`，非管理员 `403`，身份云不可用 `502`，不自行放行。
- 候选人自查询与自服务（`GET /me`、`PUT /me/position`、`POST /me/records`、`GET /candidates/{id}`）凭 `query_token`；缺失或无效 `401`；写接口响应不回显 `query_token`。
- 凭证比较使用常量时间比较，不用普通 `!=`。
- 不另立独立管理 Token；身份云地址由 `QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`。

## 3. 网关与跨域验收

- 生产入口走系统级 API 网关：`https://api.quanttide.com/qtrecurit`，网关只做转发，回源 FC。
- 网关路由与 provider 路由一一对应；旧 `/api/v1` 路径必须下线，回读 `404`。
- 浏览器跨域来源配到 `QTRECURIT_CORS_ORIGINS`；`OPTIONS` 预检返回 `204`，允许 `Authorization / Content-Type`。
- 网关回读：`GET /qtrecurit/healthz` 返回 `{"status":"ok"}`；`GET /qtrecurit/assessments` 返回小节数组；`GET /qtrecurit/positions` 返回岗位数组；无凭证访问 `/qtrecurit/me`、`/qtrecurit/me/position`、`/qtrecurit/me/records` 与 `/qtrecurit/candidates` 返回 `401`。

## 4. 数据验收

- 考核说明正本是 Lite 的 `src/lite/data/assessment/*.ts`；岗位广告面正本是 Site 的 `src/site/src/data/positions.ts`。Provider 种子均由 `scripts/sync-provider-data.mjs` 生成，不手抄正文。
- `node scripts/sync-provider-data.mjs --check` 通过；`node scripts/sync-studio-data.mjs --check` 通过。
- 种子对象已上传到 `oss://qtrecurit-provider/qtrecurit/assessments.json` 与 `oss://qtrecurit-provider/qtrecurit/positions.json`，桶内对象与本地种子一致；种子一致性由 `internal/api` 的种子守卫测试把关（键名、契约形状、考核小节引用、岗位职责非空）。
- 展示层文案（`models/display.ts`、示意案例、档案状态卡）留在 Lite，不进 Provider。
- 岗位只存证据要求契约，匹配按 `Record.type` 归消费端；`assessment` 映射与 `evidence` 清单待明确项留空，不放假数据；广告面字段随 site 正本同步。

## 5. 发布验收

- `go build ./... && go vet ./... && go test ./...` 三条全绿。
- `gofmt -l internal cmd` 无输出。
- `terraform fmt -check` 通过；`manifests/terraform/fc.tf` 注入 `QTRECURIT_CORS_ORIGINS`、`QTRECURIT_API_BASE_URL`。
- 版本号与 CHANGELOG 一致；预发布走 `provider/vX.Y.Z-alpha.N` / `-beta.N` / `-rc.N`，正式版由人工决定。
- Deploy Provider workflow 的 `Version & CHANGELOG`、`Vet & Test`、`Build & Push Image`、`Terraform Apply` 全部成功。
- 发布后回读线上 `/healthz`（`version` 与本次镜像 tag 一致）、`/assessments`、`/positions`、`/me`（无凭证 `401`）与网关入口，确认新版本已生效。

## 回归命令

```bash
cd src/provider
go build ./... && go vet ./... && go test ./...
gofmt -l internal cmd

cd ../..
node scripts/sync-provider-data.mjs --check
node scripts/sync-studio-data.mjs --check

cd manifests/terraform
terraform fmt -check
```
