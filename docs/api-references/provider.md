# Provider API 参考

qtrecurit provider 的 HTTP 接口清单。Provider 是招聘系统的数据面：内部写入考评数据（评估记录 + 信任记录），候选人凭查询凭证自查询。实现位于 `src/provider`，路由组装见 `src/provider/internal/api/router.go`；验收规则见 `docs/dev-guide/provider.md`。

## 基址

| 环境 | 基址 |
|---|---|
| 生产（系统级 API 网关） | `https://api.quanttide.com/qtrecurit` |
| 本地 | `http://127.0.0.1:8000` |

网关只做转发，回源 FC 直连地址见 `manifests/terraform/outputs.tf`。旧 `/api/v1` 路径已下线。

## 通用约定

- 请求体与响应体都是 JSON；错误只有一种形状：

```json
{"error": {"code": "not_found", "message": "record not found"}}
```

- 状态码：`200` 成功、`201` 新建、`204` 删除成功、`400` 参数非法、`401` 未认证、`403` 无权限、`404` 资源不存在、`405` 方法不允许、`500` 服务端错误、`502` 身份云不可用。
- 读接口公开；写接口与候选人自查询需要认证，见下。
- 浏览器跨域来源配到 `QTRECURIT_CORS_ORIGINS`；`OPTIONS` 预检返回 `204`，允许 `Authorization / Content-Type`。

## 认证

### 内部写入（身份云管理员）

`GET/POST /candidates`、`PUT/DELETE /candidates/{id}` 需要 `Authorization: Bearer <access_token>`，服务端经 qtcloud-auth `/userinfo` 核对 `role=admin`。身份云地址由 `QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`，不另立独立 Token。

| 情况 | 响应 |
|---|---|
| 无 `Bearer` 头、非 Bearer 方案、凭据无效 | `401` `authorization_required` |
| 令牌已撤销 / 已过期 | `401` `token_revoked` / `401` `token_expired` |
| 令牌有效但 `role` 不是 `admin` | `403` `FORBIDDEN` |
| 身份云超时、连不上、5xx、响应不可解析 | `502` `auth_upstream_unavailable` |

### 候选人自查询（查询凭证）

`GET /me`、`GET /candidates/{id}` 需要 `Authorization: Bearer <query_token>`。查询凭证在创建候选人时自动签发；缺失或无效返回 `401`。响应不回显 `query_token`。

## 考核说明（只读）

考核说明的小节形状与 Lite 的 `src/lite/src/models/assessment.ts` 一致，页面可直接消费。

### 小节契约

```ts
Section { name, title, blocks: Block[] }
Block = p | list | tiers | link
Item  = { name?, detail, gate? }
Tier  = { name, owner, description }
```

| 块类型 | 字段 | 说明 |
|---|---|---|
| `p` | `text` | 正文段 |
| `list` | `ordered`、`items` | 列表；`ordered:false` 也保留 |
| `tiers` | `tiers` | 三级漏斗卡片 |
| `link` | `lead`、`text`、`url` | 段末外链 |

### 列表

```http
GET /assessments
```

返回 `Section[]`：

```json
[
  {
    "name": "tiers",
    "title": "三级漏斗",
    "blocks": [
      { "kind": "p", "text": "上一级不过，淘汰到下一级。" },
      {
        "kind": "tiers",
        "tiers": [
          { "name": "标准模式", "owner": "量潮科技", "description": "完成客户付费任务" }
        ]
      }
    ]
  }
]
```

### 详情

```http
GET /assessments/{id}
```

`id` 即 `section.name`（如 `tiers`、`scoring`）。返回单个 `Section`；不存在返回 `404`。

## 政策与筛选标准（只读）

| 端点 | 返回 |
|---|---|
| `GET /policies` | `Policy[]` |
| `GET /policies/{id}` | `Policy` |
| `GET /criteria` | `Criterion[]` |
| `GET /criteria/{id}` | `Criterion` |

字段：

| 资源 | 字段 |
|---|---|
| `Policy` | `id`、`title`、`content`、`status` |
| `Criterion` | `id`、`title`、`description`、`status` |

## 候选人档案

### 字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 候选人 id |
| `name` | string | 姓名，创建时必填 |
| `query_token` | string | 查询凭证，创建时自动签发；自查询响应不回显 |
| `query_token_issued_at` | string | 凭证签发时间（RFC 3339） |
| `query_token_expires_at` | string | 凭证过期时间（RFC 3339）；空表示旧数据未设过期时间 |
| `query_token_revoked_at` | string | 凭证撤销时间（RFC 3339）；空表示未撤销 |
| `level` | string | 考核分层 |
| `track` | string | 序列轨道 |
| `records` | `Record[]` | 评估记录与信任记录同构 |
| `created_at` / `updated_at` | string | RFC 3339 时间戳 |

`Record` 字段：`type`、`title`、`description`、`date`、`source`、`status`。

### 列表（内部）

```http
GET /candidates
Authorization: Bearer <admin access_token>
```

返回 `Candidate[]`。

### 创建（内部）

```http
POST /candidates
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

```json
{
  "name": "张三",
  "level": "实训生",
  "track": "T0-A",
  "records": [
    {"type": "问卷分析", "title": "责任心问卷", "description": "结构化问卷分析结果", "date": "2026-08-01", "source": "CLI 采集", "status": "done"}
  ]
}
```

返回 `201`，响应含 `query_token`（只此一次）。

### 更新 / 删除（内部）

```http
PUT /candidates/{id}
DELETE /candidates/{id}
Authorization: Bearer <admin access_token>
```

`PUT` 整条替换（不覆盖查询凭证生命周期）；`DELETE` 返回 `204`，档案删除后原查询凭证随之失效。

### 查询凭证生命周期（内部）

```http
POST /candidates/{id}/query-token
DELETE /candidates/{id}/query-token
Authorization: Bearer <admin access_token>
```

- `POST` 重新签发：旧凭证立即失效，返回新凭证（只此一次）。
- `DELETE` 撤销当前凭证；重复撤销幂等，返回 `204`。
- 凭证默认 90 天过期（`QTRECURIT_QUERY_TOKEN_TTL` 可配）；过期/撤销后自查询返回 `401`，错误码分别为 `QUERY_TOKEN_EXPIRED` / `QUERY_TOKEN_REVOKED`。

### 自查询

```http
GET /me
Authorization: Bearer <query_token>
```

返回当前候选人的 `Candidate`（不含 `query_token`）。也可按 id 查询：

```http
GET /candidates/{id}
Authorization: Bearer <query_token>
```

## 健康检查

```http
GET /healthz
```

返回 `{"status":"ok"}`，无需认证。

## 网关路由

| 网关路由 | 回源 |
|---|---|
| `GET /qtrecurit/healthz` | `/healthz` |
| `GET /qtrecurit/policies` | `/policies` |
| `GET /qtrecurit/policies/{id}` | `/policies/{id}` |
| `GET /qtrecurit/criteria` | `/criteria` |
| `GET /qtrecurit/criteria/{id}` | `/criteria/{id}` |
| `GET /qtrecurit/assessments` | `/assessments` |
| `GET /qtrecurit/assessments/{id}` | `/assessments/{id}` |
| `GET /qtrecurit/candidates` | `/candidates` |
| `POST /qtrecurit/candidates` | `/candidates` |
| `GET /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `PUT /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `DELETE /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `POST /qtrecurit/candidates/{id}/query-token` | `/candidates/{id}/query-token` |
| `DELETE /qtrecurit/candidates/{id}/query-token` | `/candidates/{id}/query-token` |
| `GET /qtrecurit/me` | `/me` |
