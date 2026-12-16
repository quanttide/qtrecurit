# Provider 验收规则

本规则用于 qtrecurit provider 的改动验收：契约、鉴权、网关、数据、发布五面都过，才算可交付。任一项不通过即打回，不带病发布。

## 1. 契约验收

- 路由不带 `/api/v1` 之类版本前缀：`/healthz`、`/policies`、`/policies/{id}`、`/criteria`、`/criteria/{id}`、`/positions`、`/positions/{id}`、`/applications`、`/applications/{id}`、`/candidates`、`/candidates/{id}`。
- `POST /applications` 是 Lite 唯一数据入口：公开提交，接收结构化申请字段（`mode` / `name` / `email` / `internship_type` / `job_type` / 按模式的 `work_plan`）；`id` / `status` / `review_note` / 时间戳由服务端维护，客户端伪造值必须被忽略。
- `GET/PUT/DELETE /applications` 与 `GET /applications/{id}` 为内部管理员接口；`PUT` 只允许改 `status` 与 `review_note`，申请正文不可改写。
- 申请模式为 `标准模式` / `众包模式` / `课堂模式`，各模式 `work_plan` 必填字段按 `docs/api-references/provider.md` 校验；缺失或非法返回 `400` `VALIDATION_ERROR`。
- 错误体统一为 `{"error":{"code":"...","message":"..."}}`；身份云错误沿用 toolkit 的 `token_revoked` / `token_expired` / `authorization_required` / `auth_upstream_unavailable`。
- 旧接口已删除：`GET /assessments`、`GET /assessments/{id}`、`GET /me`、`PUT /me/position`、`POST /me/records`、`POST/DELETE /candidates/{id}/query-token` 必须返回 `404`。

## 2. 鉴权验收

- 内部端点（`GET/POST/PUT/DELETE /applications`、`GET/POST/PUT/DELETE /candidates`）经 qtcloud-auth `/userinfo` 核对 `role=admin`；缺失或无效凭据 `401`，非管理员 `403`，身份云不可用 `502`，不自行放行。
- 公开端点：只读（`/policies`、`/criteria`、`/positions`）与 `POST /applications` 不需要凭证。
- `POST /applications` 不走管理员鉴权，但来源受 `QTRECURIT_CORS_ORIGINS` 约束。
- 不另立独立管理 Token；身份云地址由 `QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`。
- 候选人契约不再包含 `query_token*` 字段；候选人详情读取不再由查询凭证鉴权。

## 3. 网关与跨域验收

- 生产入口走系统级 API 网关：`https://api.quanttide.com/qtrecurit`，网关只做转发，回源 FC。
- 网关路由与 provider 路由一一对应；旧 `/api/v1` 路径与已删除旧接口必须下线，回读 `404`。
- 浏览器跨域来源配到 `QTRECURIT_CORS_ORIGINS`；`OPTIONS` 预检返回 `204`，允许 `Authorization / Content-Type` 与 `GET / POST / PUT / DELETE`。
- 网关回读：`GET /qtrecurit/healthz` 返回 `{"status":"ok"}`；`GET /qtrecurit/positions` 返回岗位数组；`POST /qtrecurit/applications` 可创建；无凭证访问 `/qtrecurit/applications`、`/qtrecurit/candidates` 返回 `401`。

## 4. 数据验收

- 岗位广告面正本是 Site 的 `src/site/src/data/positions.ts`；Provider 种子由 `scripts/sync-provider-data.mjs` 生成，不手抄正文。
- `node scripts/sync-provider-data.mjs --check` 通过；`node scripts/sync-studio-data.mjs --check` 通过。
- 种子对象已上传到 `oss://qtrecurit-provider/qtrecurit/assessments.json` 与 `oss://qtrecurit-provider/qtrecurit/positions.json`，桶内对象与本地种子一致；种子一致性由 `internal/api` 的种子守卫测试把关（键名、契约形状、考核小节引用、岗位职责非空）。
- 申请记录保存在 `applications` 集合，与 `candidates` 分开；何时转为候选人由内部决定，接口不自动合并。
- 岗位数据保留，`GET /positions` 与 `GET /positions/{id}` 不删。

## 5. 发布验收

- `go build ./... && go vet ./... && go test ./...` 三条全绿。
- `gofmt -l internal cmd` 无输出。
- `terraform fmt -check` 通过；`manifests/terraform/fc.tf` 注入 `QTRECURIT_CORS_ORIGINS`、`QTRECURIT_API_BASE_URL`。
- 版本号与 CHANGELOG 一致；预发布走 `provider/vX.Y.Z-alpha.N` / `-beta.N` / `-rc.N`，正式版由人工决定。
- Deploy Provider workflow 的 `Version & CHANGELOG`、`Vet & Test`、`Build & Push Image`、`Terraform Apply` 全部成功。
- 发布后回读线上 `/healthz`（`version` 与本次镜像 tag 一致）、`/positions`、`POST /applications`、`/applications`（无凭证 `401`）与网关入口，确认新版本已生效。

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
