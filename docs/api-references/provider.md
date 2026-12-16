# Provider API 参考

qtrecurit provider 的 HTTP 接口清单。Provider 是招聘系统的数据面：内部写入考评数据（评估记录 + 信任记录），候选人凭查询凭证自查询；岗位定义认什么证据，证据按岗位积累。实现位于 `src/provider`，路由组装见 `src/provider/internal/api/router.go`；验收规则见 `docs/dev-guide/provider.md`。

## 基址

| 环境 | 基址 |
|---|---|
| 生产（系统级 API 网关） | `https://api.quanttide.com/qtrecurit` |
| 本地 | `http://127.0.0.1:8000` |

网关只做转发，回源 FC 直连地址见 `manifests/terraform/outputs.tf`。旧 `/api/v1` 路径已下线。

## 通用约定

- 请求体与响应体都是 JSON；错误只有一种形状：

```json
{"error": {"code": "NOT_FOUND", "message": "record not found"}}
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

### 候选人自查询与自服务（查询凭证）

`GET /me`、`PUT /me/position`、`POST /me/records`、`GET /candidates/{id}` 需要 `Authorization: Bearer <query_token>`。查询凭证在创建候选人时自动签发；缺失或无效返回 `401`。响应不回显 `query_token`。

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

## 岗位（只读）

岗位是证据的记账单位：招聘门户（site）讲清楚的是广告面（职责、薪酬），Provider 承载的是证据目标面——这个岗位走哪条考核路径、认什么证据。两面在同一个契约里：广告面字段由 site 岗位正本同步进种子，证据目标面字段在种子维护。候选人档案按 `position` 挂目标岗位，证据按岗位积累。

### 岗位契约

```ts
Position {
  id, name, employer,
  employment?, category?, duty?, salary?,
  assessment: { mode?, direction?, sections? },
  evidence: EvidenceRequirement[]
}
EvidenceRequirement { id, title, description?, record_types, gate? }
```

| 字段 | 说明 |
|---|---|
| `id` | 语义键（如 `data-engineer`），兼种子键与路由 id |
| `name` | 岗位名 |
| `employer` | 雇主 id（招聘门户 employers 的键：`qttech` / `qtacademy`） |
| `employment` | 用工类型（全职 / 实习 / 兼职），广告面字段 |
| `category` | 岗位类别（技术类 / 产品类 / 市场类 / 职能类 / 管理类 / 科研类），广告面字段 |
| `duty` | 岗位职责，广告面字段 |
| `salary` | 薪酬待遇，广告面字段；未填不输出 |
| `assessment.mode` | 三级漏斗模式（标准 / 众包 / 课堂，见考核说明 `tiers` 小节）；映射未定稿时为空 |
| `assessment.direction` | 标准模式的考核方向（数据 / 课堂 / 云 / 咨询，即考核题目四方向）；映射未定稿时为空 |
| `assessment.sections` | 该岗位要看的考核说明小节（`assessments` 的 `name` 子集） |
| `evidence` | 证据要求清单：这个岗位认什么证据；空数组表示尚未定义 |

| 证据要求字段 | 说明 |
|---|---|
| `id` | 证据类型键（如 `paid-task`） |
| `title` | 证据名（如 客户付费任务） |
| `description` | 补充说明 |
| `record_types` | 认哪些 `Record.type`：候选人 `records` 中 type 命中即视为该要求的证据实例 |
| `gate` | 闸门证据：缺失即不适配该岗位（与评分规则第四项同语义） |

### 匹配语义

Provider 只存契约、不做匹配判断：岗位的证据要求（要求清单）与候选人 `records`（证据实例）按 `Record.type` 对上，匹配归消费端——Lite 呈现「我有什么 / 还缺什么」，Studio 呈现「该岗位证据齐不齐」。证据实例可跨岗位复用，不被岗位切碎。

### 列表与详情

```http
GET /positions
GET /positions/{id}
```

返回 `Position[]` / 单个 `Position`；`id` 即种子键；不存在返回 `404`。正本分两层：广告面字段（`name` / `employer` / `employment` / `category` / `duty` / `salary`）来自 site 的 `src/site/src/data/positions.ts`，由 `scripts/sync-provider-data.mjs` 生成进 `src/provider/seed/positions.json`；`assessment` 映射与 `evidence` 清单为 Provider 专属字段，留空表示待明确项、不放假数据，同步时按 id 保留。线上数据桶：`oss://qtrecurit-provider/qtrecurit/positions.json`（与考核种子同桶，改内容 = 传对象，不发版本）。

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
| `position` | string | 目标岗位 id（`positions` 的键）；空表示未定岗；内部 `PUT` 整条替换，候选人可用 `PUT /me/position` 设定 |
| `records` | `Record[]` | 评估记录与信任记录同构 |
| `created_at` / `updated_at` | string | RFC 3339 时间戳 |

`Record` 字段：`type`、`title`、`description`、`date`、`source`、`status`。候选人通过 `POST /me/records` 提交的记录，`source` 固定为「候选人提交」、`status` 固定为 `submitted`，后续由甲方评估更新。

### 列表（内部）

```http
GET /candidates?position={id}
Authorization: Bearer <admin access_token>
```

返回 `Candidate[]`；可选 `?position=` 按目标岗位过滤（Studio 按岗位看候选人），无命中返回空数组。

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
  "position": "data-engineer",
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

### 设置目标岗位（候选人自服务）

```http
PUT /me/position
Authorization: Bearer <query_token>
Content-Type: application/json
```

```json
{"position": "data-engineer"}
```

- `position` 必填；非空时必须是已存在的岗位 id，否则返回 `404` `NOT_FOUND`。
- 传空字符串 `""` 表示清空目标岗位。
- 返回 `200` 与更新后的 `Candidate`（不含 `query_token`）。

### 提交证据记录（候选人自服务）

```http
POST /me/records
Authorization: Bearer <query_token>
Content-Type: application/json
```

```json
{
  "type": "历史行为",
  "title": "实训项目交付",
  "description": "按时交付数据分析任务",
  "date": "2026-08-05"
}
```

- `type` 与 `title` 必填，缺失返回 `400` `VALIDATION_ERROR`；`description`、`date` 可选，`date` 省略时取当天（UTC，`YYYY-MM-DD`）。
- 记录追加到候选人 `records`，`source` 固定为「候选人提交」、`status` 固定为 `submitted`。
- 返回 `201` 与更新后的 `Candidate`（不含 `query_token`）。

## 健康检查

```http
GET /healthz
```

返回 `{"status":"ok","version":"<镜像 tag>"}`，无需认证。`version` 由构建注入（Dockerfile `ARG VERSION` ← 部署 workflow 传镜像 tag），发布验收回读比对即可确认新版本已生效。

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
| `GET /qtrecurit/positions` | `/positions` |
| `GET /qtrecurit/positions/{id}` | `/positions/{id}` |
| `GET /qtrecurit/candidates` | `/candidates` |
| `POST /qtrecurit/candidates` | `/candidates` |
| `GET /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `PUT /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `DELETE /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `POST /qtrecurit/candidates/{id}/query-token` | `/candidates/{id}/query-token` |
| `DELETE /qtrecurit/candidates/{id}/query-token` | `/candidates/{id}/query-token` |
| `GET /qtrecurit/me` | `/me` |
| `PUT /qtrecurit/me/position` | `/me/position` |
| `POST /qtrecurit/me/records` | `/me/records` |
