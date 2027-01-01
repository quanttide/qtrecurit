# Provider API 参考

qtrecurit provider 的 HTTP 接口清单。Provider 是招聘系统的数据面：Lite 的申请表单直接提交到 Provider，内部（Studio / CLI）读写候选人档案与考评记录；岗位定义仍保留在 Provider。实现位于 `src/provider`，路由组装见 `src/provider/internal/api/router.go`；验收规则见 `docs/dev-guide/provider.md`。

> 本文同时登记现行契约（provider 0.2.0 线）与课题考试系统目标契约（provider 0.3.0 线，标题标注「目标」）。目标端点的实现进度见 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope provider`，正式版 `qtcloud-devops plan show -v v0.3.0 --repo qtrecurit --scope provider`）；未上线前线上访问返回 404。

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

- 状态码：`200` 成功、`201` 新建、`204` 删除成功、`400` 参数非法、`401` 未认证、`403` 无权限、`404` 资源不存在、`405` 方法不允许、`409` 状态冲突（状态门槛 / 重复 id）、`500` 服务端错误、`502` 身份云不可用。
- 读接口公开；申请提交是公开写接口；其余写接口与内部读取需要管理员认证，见下。
- 浏览器跨域来源配到 `QTRECURIT_CORS_ORIGINS`；`OPTIONS` 预检返回 `204`，允许 `Authorization / Content-Type`。

## 认证

### 公开接口

- 只读：`GET /policies`、`GET /criteria`、`GET /positions`、`GET /healthz`。
- 课题只读（目标）：`GET /topics`、`GET /topics/{id}` 匿名只返回 `status=open` 的课题；带管理员 Bearer 时可见全部状态。
- 申请提交：`POST /applications` 无需认证，供 Lite 报考直接提交；来源由 `QTRECURIT_CORS_ORIGINS` 约束。
- 本人操作（目标）：`GET /applications/{id}?token=`、`PUT /applications/{id}/plan?token=`、`GET/POST /applications/{id}/submissions?token=`、`GET /applications/{id}/evaluation?token=` 凭报名查询凭证读 / 写自己的报考；评审结果仅结论已出后可读；身份云登录接入后保留凭证兼容。

### 内部读取与写入（身份云管理员）

`GET/POST/PUT/DELETE /topics`、`GET/PUT/DELETE /topics/{id}`（带管理员令牌的读可见全状态）、`GET/POST /applications`、`GET/PUT/DELETE /applications/{id}`、`GET /applications/{id}/submissions`、`PUT /applications/{id}/acceptance`、`GET/PUT /applications/{id}/evaluation`、`GET/POST /candidates`、`GET/PUT/DELETE /candidates/{id}` 需要 `Authorization: Bearer <access_token>`，服务端经 qtcloud-auth `/userinfo` 核对 `role=admin`。身份云地址由 `QTRECURIT_API_BASE_URL` 派生 `<base>/qtcloud-auth`，不另立独立 Token。

| 情况 | 响应 |
|---|---|
| 无 `Bearer` 头、非 Bearer 方案、凭据无效 | `401` `authorization_required` |
| 令牌已撤销 / 已过期 | `401` `token_revoked` / `401` `token_expired` |
| 令牌有效但 `role` 不是 `admin` | `403` `FORBIDDEN` |
| 身份云超时、连不上、5xx、响应不可解析 | `502` `auth_upstream_unavailable` |

## 课题（0.3.0 线目标）

课题是甲方（量潮）预先提出的考题：题面契约、验收清单与交付物要求都在课题里；考生报考课题、交卷、评审都在课题契约上跑。题面正本在 Provider 数据面（不改 site / lite 源码），改题 = 写一次契约，热生效不发版。

### 课题契约

```ts
Topic {
  id: string                         // 语义键，如 data-retail-dashboard；创建时必填
  title: string
  description: string                // 一句话
  mode: "标准模式" | "众包模式" | "课堂模式"
  direction?: "量潮数据" | "量潮课堂" | "量潮云" | "量潮咨询"
  content: string                   // Markdown：背景 / 要求 / 支持与分成 / 验收
  acceptance: AcceptanceCriterion[]    // 验收清单；text 原文是判定键
  deliverables: DeliverableRequirement[]
  steps?: Step[]                     // 可选分步任务
  window: { open_at: string; close_at: string }
  quota?: number
  status: "draft" | "open" | "closed"
  created_at: string
  updated_at: string
}
AcceptanceCriterion { id: string; text: string; gate?: boolean }
DeliverableRequirement { id: string; name: string; type: string; required: boolean }
Step { id: string; text: string }
```

- `text` 原文是评审判定键（同 qtconsult 验收原文口径）：改了 `text`，按原文落下的旧判定不再计数，重判追加进 `history`。
- `gate: true` 是必须通过的闸门，与评分规则第四项（审议结果）和岗位 `EvidenceRequirement.gate` 同语义。
- `deliverables` 中 `required: true` 的类型，交卷时必须齐（见交卷校验）。
- `id` 语义键兼数据键与路由 id；创建时必填，重复返回 `409` `CONFLICT`。

### 课题列表（公开）

```http
GET /topics?mode={mode}&direction={direction}&status={status}
```

- 匿名只返回 `status=open`；`mode` / `direction` 可选过滤；无命中返回空数组，不返回 `draft` / `closed`。
- 带管理员 Bearer 时可用 `status=draft|open|closed|all` 看全部状态，用于后台与 CLI 维护。

### 课题详情（公开）

```http
GET /topics/{id}
```

匿名只读 `status=open` 的课题；未知 id 或非 open 返回 `404` `NOT_FOUND`。带管理员 Bearer 时可见全部状态。

### 新建（内部）

```http
POST /topics
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

请求体为课题 JSON（`id` 必填）；`title`、`description`、`mode`、`content`、`acceptance`、`deliverables`、`window`、`status` 必填，缺失返回 `400` `VALIDATION_ERROR`。返回 `201` 与写入后的 `Topic`。同 id 重复新建返回 `409` `CONFLICT`。

### 整条替换（内部）

```http
PUT /topics/{id}
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

整条替换不合并字段；路径 id 与请求体 id 不一致返回 `400` `VALIDATION_ERROR`，未知 id 返回 `404` `NOT_FOUND`。改写正文 / 验收标准后下次读取即生效（热改），不发版。返回 `200` 与替换后的 `Topic`。

### 删除（内部）

```http
DELETE /topics/{id}
Authorization: Bearer <admin access_token>
```

返回 `204`；未知 id 返回 `404` `NOT_FOUND`。只删课题契约，已有报考 / 交卷 / 评审记录不随之删。

## 申请（Lite 表单提交）

> 现行（provider 0.2.0）契约；0.3.0 线扩展见下文「报考扩展」。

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
  internship_type: "正式实习"
  job_type: "技术类" | "产品类" | "市场类" | "职能类" | "管理类"
  job_title?: string
  work_plan: WorkPlan
  review_note?: string
  created_at: string
  updated_at: string
}
```

教学实习已废止，仅保留历史记录可读。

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
  "internship_type": "正式实习",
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
  "internship_type": "正式实习",
  "job_type": "技术类",
  "work_plan": {
    "course": "数据可视化",
    "plan": "每周完成一章并输出练习",
    "output": "一个包含自己创造的可视化作品",
    "deadline": "4 周内"
  }
}
```

返回 `201` 与 `{"application": Application, "queryToken": "…"}`（含服务端生成的 `id` 与 `status: "submitted"`；`queryToken` 用于本人 `?token=` 查询）。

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

## 报考扩展（0.3.0 线目标）

0.3.0 线把申请升级为「报考课题」：新增 `topic` 与统一 `plan`，状态机扩展到交卷 / 评审；`POST /applications` 仍是 Lite 唯一公开入口，旧记录与旧字段在迁移期按兼容读取。

```ts
Application {
  // 既有字段保留：id / name / email / school / internship_type / job_type / job_title ...
  topic: string                 // 课题 id（新增；新提交必填）
  plan: {                      // 由 work_plan 收敛，字段按 topic.mode 校验
    approach: string
    support?: string
    split?: string
    team?: string[]
    expected_referrals?: number
  }
  status:
    | "submitted" | "reviewing" | "revision"   // 方案审核
    | "approved"                              // 立项通过，可交卷
    | "delivered"                             // 已交卷，待评审
    | "evaluating"                            // 评审中
    | "passed" | "rejected"                   // 结果
  revision: number             // 方案迭代次数，≤ 3
  review_note?: string
  created_at: string
  updated_at: string
}
```

- 提交：`POST /applications` 新增 `topic`（必填，须指向存在且 `open` 的课题）；`plan.approach` 必填，其余按 `topic.mode` 校验；`mode` 可由 `topic.mode` 推导（迁移期兼容旧 `mode` / `work_plan` 字段）。
- 幂等：同一 `email` + `topic` 重复提交不新建，返回 `200` 与既有 `Application` 并签发新的 `queryToken`（旧凭证保留有效）；首次新建 `201`。
- 状态门槛：`submitted → reviewing`（管理员开始审核）→ `revision`（驳回，可再次提交，`revision ≤ 3`）→ `approved`（立项通过）→ `delivered`（交卷）→ `evaluating`（评审）→ `passed` / `rejected`；未 `approved` 不能交卷。
- 方案重提：`PUT /applications/{id}/plan?token=`（本人），仅 `status=revision` 可调；`plan` 校验同提交；成功后 `revision + 1`、状态回到 `submitted`；`revision` 达 3 后再提返回 `409` `CONFLICT`。
- 旧记录：`accepted` 按 `approved` 读取（不再新写）；其余旧字段保留兼容读取，不主动改写存量。
- 列表过滤扩展为 `?topic={topic}&status={status}&mode={mode}`。
- `PUT /applications/{id}` 仍只接受 `status` 与 `review_note`；`status` 合法取值随上述状态机扩展，非法返回 `400` `VALIDATION_ERROR`。

## 交卷（Submissions，0.3.0 线目标）

考生在方案立项（`approved`）后交卷；交卷追加轮次，不覆盖历史。交付物与过程说明放在交卷里，供评审逐条核对。

### 交卷契约

```ts
Submission {
  id: string
  application: string
  topic: string
  round: number
  deliverables: [{ id?: string; name: string; type: string; url: string }]
  summary: string                // 过程说明 / 复盘
  submitted_at: string
}
```

### 交卷（本人）

```http
POST /applications/{id}/submissions?token=<查询凭证>
Content-Type: application/json
```

请求体 `{ deliverables, summary }`：

- 仅 `status` 为 `approved` 或 `delivered` 的报考可交卷；其余状态返回 `409` `CONFLICT`。
- `deliverables` 至少一项，`name` / `type` / `url` 必填；课题 `deliverables` 中 `required: true` 的类型必须至少出现一项，缺失返回 `400` `VALIDATION_ERROR`。
- `summary` 必填；服务端生成 `id`、`round`（自增）与 `submitted_at`，并把报考状态置为 `delivered`。
- 返回 `201` 与 `Submission`。

### 交卷列表（本人 / 内部）

```http
GET /applications/{id}/submissions?token=<查询凭证>
GET /applications/{id}/submissions          # 管理员
```

返回 `Submission[]`（按 round 升序）；本人凭查询凭证可读自己的，管理员可读全部。

## 评审（Evaluations，0.3.0 线目标）

评审按课题的验收标准逐条落判定，再给维度档位、闸门与结论。判定只追加不覆盖（同 qtconsult `marks` / `history` 口径）；未评的条目不默认通过。

### 评审契约

```ts
Evaluation {
  application: string
  topic: string
  checks: [{ criterion: string; passed: boolean; note?: string; by: string; at: string }]
  scores: [{ dimension: string; band: string; note?: string }]
  gate: { passed: boolean; note?: string; by: string; at: string }
  conclusion: "passed" | "rejected"
  history: [{ field: string; criterion?: string; passed?: boolean; note?: string; by: string; at: string }]
  evaluated_at: string
}
```

- `checks[].criterion` 是课题 `acceptance[].text` 原文；每次判定按原文记录，改判追加 `history`，不擦旧条目。
- `scores` 对应评分规则前三项档位（客户支付金额 / 复盘质量 / 协作过程）；`gate` 对应第四项「审议结果」的必须通过的闸门。
- `by` 由身份云管理员账号回填，请求体给不了。

### 逐条落验收判定（内部）

```http
PUT /applications/{id}/acceptance
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

```json
{"criterion": "交付物能打开且可复现", "passed": true, "note": "已核对"}
```

- 仅 `status` 为 `delivered` / `evaluating` 的报考可评；尚未交卷返回 `409` `CONFLICT`；未知 `criterion`（不在课题 `acceptance[].text` 中）返回 `400` `VALIDATION_ERROR`。
- 首次落判定把状态由 `delivered` 置为 `evaluating`；改判追加 `history`。返回 `200` 与更新后的 `Evaluation`。

### 落评审结论（内部）

```http
PUT /applications/{id}/evaluation
Authorization: Bearer <admin access_token>
Content-Type: application/json
```

```json
{
  "scores": [
    {"dimension": "客户支付金额", "band": "100 元及以上", "note": ""},
    {"dimension": "复盘质量", "band": "超出最低标准", "note": "启发了两条清单"}
  ],
  "gate": {"passed": true, "note": "三级代表大会与创始人一致通过"},
  "conclusion": "passed"
}
```

- 仅在 `delivered` / `evaluating` 时可落；无交卷返回 `409` `CONFLICT`。
- `scores` 非空，每项 `dimension` / `band` 必填；`gate` 必填。
- 闸门硬规则：课题 `acceptance` 中任一 `gate: true` 项未通过（含未落判定），或 `gate.passed=false` 时，`conclusion` 不可为 `passed`（返回 `400` `VALIDATION_ERROR`）；其余按评审人结论。
- 成功把报考状态置为 `passed` / `rejected`，返回 `200` 与 `Evaluation`。
- 结论不自动合并进候选人档案；内部在必要时通过既有 `POST /candidates` / `PUT /candidates/{id}` 追加 `Record`（如 `topic-evaluation`），与「申请记录与候选人档案分开存」口径一致。

### 评审结果（内部 / 本人）

```http
GET /applications/{id}/evaluation              # 管理员：含 checks / scores / gate / history
GET /applications/{id}/evaluation?token=…      # 本人：仅结论已出后返回逐条判定与结论，不含 history / 内部备注
```

未知或无评审批次返回 `404` `NOT_FOUND`。

## 岗位（只读，后台数据保留）

岗位数据保留在 Provider，供后台与后续内部端使用；Lite 申请页不再读取岗位接口。岗位是证据的记账单位：招聘门户（site）讲清楚的是广告面（职责、薪酬），Provider 承载的是证据目标面——这个岗位走哪条考核路径、认什么证据。两面在同一个契约里：广告面字段以 site 岗位正本为准，证据目标面字段在 Provider 维护。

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
| `id` | 语义键（如 `data-engineer`），兼数据键与路由 id |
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

返回 `Position[]` / 单个 `Position`；`id` 即岗位语义键；不存在返回 `404`。正本分两层：广告面字段（`name` / `employer` / `employment` / `category` / `duty` / `salary`）以 site 的 `src/site/src/data/positions.ts` 为准；`assessment` 映射与 `evidence` 清单为 Provider 专属字段，留空表示待明确项、不放假数据。岗位数据存对象存储 `oss://qtrecurit-provider/qtrecurit/positions.json`（改内容 = 传对象，不发版本）。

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

同步从 `Candidate` 契约中删除 `query_token`、`query_token_issued_at`、`query_token_expires_at`、`query_token_revoked_at` 字段。`GET /positions`、`GET /positions/{id}` 与岗位数据保留，不删。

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
| `PUT /qtrecurit/applications/{id}/plan` | `/applications/{id}/plan` |
| `POST /qtrecurit/applications/{id}/submissions` | `/applications/{id}/submissions` |
| `GET /qtrecurit/applications/{id}/submissions` | `/applications/{id}/submissions` |
| `PUT /qtrecurit/applications/{id}/acceptance` | `/applications/{id}/acceptance` |
| `PUT /qtrecurit/applications/{id}/evaluation` | `/applications/{id}/evaluation` |
| `GET /qtrecurit/applications/{id}/evaluation` | `/applications/{id}/evaluation` |
| `GET /qtrecurit/topics` | `/topics` |
| `POST /qtrecurit/topics` | `/topics` |
| `GET /qtrecurit/topics/{id}` | `/topics/{id}` |
| `PUT /qtrecurit/topics/{id}` | `/topics/{id}` |
| `DELETE /qtrecurit/topics/{id}` | `/topics/{id}` |
| `GET /qtrecurit/candidates` | `/candidates` |
| `POST /qtrecurit/candidates` | `/candidates` |
| `GET /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `PUT /qtrecurit/candidates/{id}` | `/candidates/{id}` |
| `DELETE /qtrecurit/candidates/{id}` | `/candidates/{id}` |
