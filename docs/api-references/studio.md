# Studio 界面与 API 参考（0.3.0 线目标）

Studio 是评审 / 考核者工作台：管理员经 qtcloud-auth 登录（`role=admin`），从 Provider 读取报考、交卷、评审与候选人档案，按课题验收标准落判定。与 Lite 是同一套数据的两个视角：Lite 看自己，Studio 看全部。

> 本文件记 0.3.0 线的目标页面（规划），实现进度见 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope studio`，正式版 `qtcloud-devops plan show -v v0.3.0 --repo qtrecurit --scope studio`）。现行 0.2.0 只有「考核标准」只读页与「候选人」空态。

网关基址：`https://api.quanttide.com/qtrecurit`；本地可用 `QTRECURIT_API_BASE_URL` 覆盖。

## 页面

| 页面 | 导航 | 读接口 | 写接口 |
|:--|:--|:--|:--|
| 评审队列 | 首页 | `GET /applications?status=delivered` / `status=evaluating`、`GET /applications/{id}`、`GET /applications/{id}/submissions`、`GET /applications/{id}/evaluation` | —— |
| 评审详情 | 队列卡片进入 | `GET /topics/{id}`、`GET /applications/{id}`、`GET /applications/{id}/submissions`、`GET /applications/{id}/evaluation` | `PUT /applications/{id}/acceptance`、`PUT /applications/{id}/evaluation` |
| 报考管理 | 侧栏 / 页签 | `GET /applications?topic=&status=`、`GET /applications/{id}` | `PUT /applications/{id}`（`status` / `review_note`） |
| 候选人 | 侧栏 / 页签 | `GET /candidates`、`GET /candidates/{id}` | `POST /candidates`、`PUT /candidates/{id}` |
| 考核标准 | 侧栏 / 页签 | 静态载荷（`assets/assessment`，现行只读规则） | —— |

## 评审队列（首页）

- 工作项投影：从领域事实（`Application` / `Submission` / `Evaluation`）投影 WorkItem，**不存投影状态**；领域事实一变重投影（参照 qtconsult 交互模型）。
- 队列卡片：`评审：<课题> · <考生>`、当前状态、风险标记、主操作「去评审」。
- 风险：`blocked`（缺交付物等主操作不可执行）、`overdue`（超过截止时间）、`dueSoon`（临近截止）；截止时间取课题 `window.close_at` 或内部设定（可空）。
- 过滤：按课题 / 状态；空队列显示空态，不放假数据。

## 评审详情

- 题面：`GET /topics/{id}` 只读展示正文、验收清单（gate 标注）与交付物要求；不在 Studio 编辑题面。
- 答卷：`GET /applications/{id}/submissions` 展示交付物（名称 / 类型 / URL）与过程说明，按轮次升序。
- 逐条判定：按 `topic.acceptance` 每条给通过 / 不通过 + 备注，调 `PUT /applications/{id}/acceptance`（`{criterion, passed, note?}`）；`criterion` 用验收原文；改判追加 `history` 不覆盖。
- 维度档位：`scores` 对应客户支付金额 / 复盘质量 / 协作过程；`gate` 对应审议结果闸门。
- 结论：`PUT /applications/{id}/evaluation`（`scores`、`gate`、`conclusion`）；闸门项未过或 `gate.passed=false` 时界面禁用「通过」，服务端同样返回 `400`。
- 阻塞显示：未交卷（`approved`）不能评审（`409`）；缺必交交付物显示「缺交付物」；保存失败如实显示错误，不伪造成功。
- 历史：展示 `history`（谁、何时、改判内容）。

## 报考管理

- 列表：`GET /applications?topic=&status=`；展示姓名、课题、方案摘要、`revision` 次数与状态。
- 审核动作：`PUT /applications/{id}` 只改 `status` 与 `review_note`：
  - `reviewing` 开始审核
  - `revision` 驳回待重提（展示已驳回次数，达 3 次不再允许重提）
  - `approved` 立项通过（进入可交卷）
  - `rejected` 拒绝
- 详情只读方案正文，不提供改写方案（方案只能本人 `PUT /applications/{id}/plan`）。

## 候选人档案

- 列表与详情：`GET /candidates`（可带 `?position=`）、`GET /candidates/{id}`；展示 `level` / `track` / `position` 与 `records`。
- 记录：`POST /candidates`、`PUT /candidates/{id}` 追加或更新 `Record`（如 `type: topic-evaluation`）；记录类型与 `Position.evidence.record_types` 对齐。
- **不自动合并**：`Application` 与 `Candidate` 分开存；由内部决定何时建档 / 追加记录，接口不自动合并。

## 考核标准

- 保留现行只读规则页（静态载荷由 `scripts/sync-studio-data.mjs` 从 Lite 帮助页生成）；题面以 Provider `GET /topics` 为准，不在 Studio 抄题、不在 Studio 编辑题面（走 CLI / API）。

## 认证与错误

- 管理接口需 `Authorization: Bearer <access_token>`，经 qtcloud-auth `/userinfo` 核对 `role=admin`；无票 `401`，非管理员 `403`，身份云不可用 `502`。
- 写门槛错误：`409` `CONFLICT`（状态不允许 / 重复 id）、`400` `VALIDATION_ERROR`（字段或闸门规则不合法），按 Provider 错误体 `{"error":{"code","message"}}` 展示中文提示。

## 工作项投影规则

- 一个领域对象可投影多个 WorkItem（如同时有「补交卷」「去评审」）；`sources` 第一项为主来源。
- `blocked_by` 只解释当前主操作为什么不可执行，不等同于领域对象不能推进。
- 投影与风险计算放在交互层（建议 `lib/interaction/` 纯函数，仿 qtconsult）；页面不复制业务状态。
