# Provider API 参考

qtrecurit provider 的 HTTP 接口清单。Provider 是招聘系统的数据面：Lite 的申请表单直接提交到 Provider，内部（Studio / CLI）读写候选人档案与考评记录；岗位定义仍保留在 Provider。实现位于 `src/provider`，路由组装见 `src/provider/internal/api/router.go`；验收规则见 `docs/dev-guide/provider.md`。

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
- 读接口公开；申请提交是公开写接口；其余写接口与内部读取需要管理员认证，见下。
- 浏览器跨域来源配到 `QTRECURIT_CORS_ORIGINS`；`OPTIONS` 预检返回 `204`，允许 `Authorization / Content-Type`。

## 认证

### 公开接口

- 只读：`GET /policies`、`GET /criteria`、`GET /positions`、`GET /healthz`。
- 申请提交：`POST /applications` 无需认证，供 Lite 申请表单直接提交；来源由 `QTRECURIT_CORS_ORIGINS` 约束。

### 内部读取与写入（身份云管理员）

`GET/POST /applications`、`GET/PUT/DELETE /applications/{id}`、`GET/POST /candidates`、`GET/PUT/DELETE /candidates/{id}` 需要 `Authorization: Bearer <access_token>`，服务端经 qtcloud-auth `/userinfo` 核对 `role=admin`。身份云地址由 `QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`，不另立独立 Token。

| 情况 | 响应 |
|---|---|
| 无 `Bearer` 头、非 Bearer 方案、凭据无效 | `401` `authorization_required` |
| 令牌已撤销 / 已过期 | `401` `token_revoked` / `401` `token_expired` |
| 令牌有效但 `role` 不是 `admin` | `403` `FORBIDDEN` |
| 身份云超时、连不上、5xx、响应不可解析 | `502` `auth_upstream_unavailable` |

## 申请（Lite 表单提交）

Lite 申请页只提交结构化字段，不提交前端生成的邮件文本；邮件由候选人自行发送，Provider 只负责落库与后续内部处理。

### 申请契约

```ts
Application {
  id: string
  status: "submitted" | "reviewing" | "accepted" | "rejected"
  mode: "标准模式" | "众包模式" | "课堂模式"
  name: string
  email: string
  school?: string
  internship_type: "正式实习" | "教学实习"
  job_type: "技术类" | "产品类" | "市场类" | "职能类" | "管理类"
  job_title?: string
  work_plan: WorkPlan
  review_note?: string
  created_at: string
  updated_at: string
}
```

`WorkPlan` 按 `mode` 取不同字段：

| 模式 | 必填字段 | 可选字段 |
|---|---|---|
| 标准模式 | `directions: string[]`（量潮数据 / 量潮课堂 / 量潮云 / 量潮咨询，至少一项）、`task: string` | `approach`、`support`（默认「不需要，独立完成」）、`split` |
| 众包模式 | `course: string`、`expected_referrals: number`（正整数） | `customers`、`channels` |
| 课堂模式 | `course: string`、`output: string` | `plan`、`deadline` |

- `id`、`status`、`created_at`、`updated_at`、`review_note` 由服务端维护；客户端提交时即使带上也会被忽略。
- `status` 新建时固定为 `submitted`。
- `name`、`email`、`mode` 必填；`email` 做基本格式校验；其余按模式校验上表必填字段，缺失返回 `400` `VALIDATION_ERROR`。
- 申请记录与候选人档案分开存；何时转为候选人由内部决定，接口不自动合并。

### 提交（公开）

```http
POST /applications
Content-Type: application/json
```

标准模式示例：

```json
{
  "mode": "标准模式",
  "name": "张三",
  "email": "zhangsan@example.com",
  "school": "浙江理工大学",
  "internship_type": "正式实习",
  "job_type": "技术类",
  "job_title": "数据工程师",
  "work_plan": {
    "directions": ["量潮数据"],
    "task": "为一家中小电商完成销售数据看板",
    "approach": "两周内访谈需求并交付看板",
    "support": "不需要，独立完成",
    "split": ""
  }
}
```

众包模式示例：

```json
{
  "mode": "众包模式",
  "name": "李四",
  "email": "lisi@example.com",
  "internship_type": "教学实习",
  "job_type": "市场类",
  "work_plan": {
    "course": "量潮数据分析入门",
    "customers": "高校学生",
    "channels": "社群与内容平台",
    "expected_referrals": 3
  }
}
```

课堂模式示例：

```json
{
  "mode": "课堂模式",
  "name": "王五",
  "email": "wangwu@example.com",
  "internship_type": "教学实习",
  "job_type": "技术类",
  "work_plan": {
    "course": "数据可视化",
    "plan": "每周完成一章并输出练习",
    "output": "一个包含自己创造的可视化作品",
    "deadline": "4 周内"
  }
}
```

返回 `201` 与创建后的 `Application`（含服务端生成的 `id` 与 `status: "submitted"`）。

### 列表（内部）

```http
GET /applications?mode={mode}&status={status}
Authorization: Bearer <admin access_token>
```

返回 `Application[]`；`mode`、`status` 可选过滤，无命中返回空数组。

### 详情（内部）

```http
GET /applications/{id}
Authorization: Bearer <admin access_token>
```

返回单个 `Application`；不存在返回 `404` `NOT_FOUND`。

### 更新审核状态（内部）

```http
PUT /applications/{id}
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

```json
{
  "status": "reviewing",
  "review_note": "安排面谈"
}
```

- 只接受 `status` 与 `review_note`；申请正文与表单字段不可通过该接口改写。
- `status` 必须是四个状态之一，非法返回 `400` `VALIDATION_ERROR`。
- 返回 `200` 与更新后的 `Application`。

### 删除（内部）

```http
DELETE /applications/{id}
Authorization: Bearer <admin access_token>
```

删除申请记录，返回 `204`；不存在返回 `404` `NOT_FOUND`。

## 岗位（只读，后台数据保留）

岗位数据保留在 Provider，供后台与后续内部端使用；Lite 申请页不再读取岗位接口。岗位是证据的记账单位：招聘门户（site）讲清楚的是广告面（职责、薪酬），Provider 承载的是证据目标面——这个岗位走哪条考核路径、认什么证据。两面在同一个契约里：广告面字段由 site 岗位正本同步进种子，证据目标面字段在种子维护。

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
| `assessment.mode` | 三级漏斗模式（标准 / 众包 / 课堂）；映射未定稿时为空 |
| `assessment.direction` | 标准模式的考核方向（数据 / 课堂 / 云 / 咨询）；映射未定稿时为空 |
| `assessment.sections` | 该岗位要看的考核说明小节子集 |
| `evidence` | 证据要求清单：这个岗位认什么证据；空数组表示尚未定义 |

| 证据要求字段 | 说明 |
|---|---|
| `id` | 证据类型键（如 `paid-task`） |
| `title` | 证据名（如 客户付费任务） |
| `description` | 补充说明 |
| `record_types` | 认哪些 `Record.type`：候选人 `records` 中 type 命中即视为该要求的证据实例 |
| `gate` | 闸门证据：缺失即不适配该岗位 |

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

## 候选人档案（内部）

候选人档案供内部（Studio / CLI）管理评估过程中的分层、轨道、目标岗位与考评记录；Lite 不再自查询，也不再有查询凭证。

### 字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 候选人 id |
| `name` | string | 姓名，创建时必填 |
| `level` | string | 考核分层 |
| `track` | string | 序列轨道 |
| `position` | string | 目标岗位 id（`positions` 的键）；空表示未定岗 |
| `records` | `Record[]` | 评估记录与信任记录同构 |
| `created_at` / `updated_at` | string | RFC 3339 时间戳 |

`Record` 字段：`type`、`title`、`description`、`date`、`source`、`status`。

### 列表（内部）

```http
GET /candidates?position={id}
Authorization: Bearer <admin access_token>
```

返回 `Candidate[]`；可选 `?position=` 按目标岗位过滤，无命中返回空数组。

### 详情（内部）

```http
GET /candidates/{id}
Authorization: Bearer <admin access_token>
```

返回单个 `Candidate`；不存在返回 `404` `NOT_FOUND`。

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

返回 `201` 与创建后的 `Candidate`。

### 更新 / 删除（内部）

```http
PUT /candidates/{id}
DELETE /candidates/{id}
Authorization: Bearer <admin access_token>
```

`PUT` 整条替换；`DELETE` 返回 `204`。

## 旧接口清理

Lite 改为纯申请表单后，以下旧接口删除：

| 旧接口 | 处理 | 原因 |
|---|---|---|
| `GET /me` | 删除 | Lite 不再提供考核台自查询 |
| `PUT /me/position` | 删除 | Lite 不再让候选人设置目标岗位 |
| `POST /me/records` | 删除 | Lite 不再让候选人提交证据记录 |
| `GET /candidates/{id}`（查询凭证版） | 删除该鉴权方式 | 改为管理员内部读取，不再由候选人凭查询凭证查询 |
| `POST /candidates/{id}/query-token` | 删除 | 查询凭证体系移除，不再签发/轮换 |
| `DELETE /candidates/{id}/query-token` | 删除 | 同上，不再撤销查询凭证 |
| `GET /assessments` | 删除 | 规则说明在 site，Lite 不二次呈现，无在线消费方 |
| `GET /assessments/{id}` | 删除 | 同上 |

同步从 `Candidate` 契约中删除 `query_token`、`query_token_issued_at`、`query_token_expires_at`、`query_token_revoked_at` 字段。`GET /positions`、`GET /positions/{id}` 与岗位种子数据保留，不删。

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
| `GET /qtrecurit/positions` | `/positions` |
| `GET /qtrecurit/positions/{id}` | `/positions/{id}` |
| `POST /qtrecurit/applications` | `/applications` |
| `GET /qtrecurit/applications` | `/applications` |
| `GET /qtrecurit/applications/{id}` | `/applications/{id}` |
| `PUT /qtrecurit/applications/{id}` | `/applications/{id}` |
| `DELETE /qtrecurit/applications/{id}` | `/applications/{id}` |
| `GET /qtrecurit/candidates` | `/candidates` |
| `POST /qtrecurit/candidates` | `/candidates` |
| `GET /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `PUT /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `DELETE /qtrecurit/candidates/{id}` | `/candidates/{id}` |
