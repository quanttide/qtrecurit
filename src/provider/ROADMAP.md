# ROADMAP — qtrecurit Provider

当前版本 `0.2.0`（`provider/v0.2.0`）：申请 API（四态）、候选人档案、岗位、政策 / 筛选标准；`file` / `oss` 快照存储；管理员经 qtcloud-auth `role=admin`。

Provider 是唯一数据面：课题、报考、交卷、评审都在这里；Lite / Studio / Site / CLI 是消费端，不各自存一份。

> 正式版范围见本文件；预发布晋级见 [TODO.md](TODO.md)；接口正本见 [docs/api-references/provider.md](../../docs/api-references/provider.md)。

## 本版：`0.3.0` 正式版（课题考试数据面）

### 课题

- [ ] 新增 `topics` 集合：`Topic`（id / title / description / mode / direction / content / acceptance / deliverables / steps / window / quota / status）
- [ ] `GET /topics` 匿名只读 `status=open`，支持 `mode` / `direction` 过滤；带管理员 Bearer 可见全部状态并按 `status` 过滤
- [ ] `GET /topics/{id}` 匿名只读 open；管理员可见全部状态
- [ ] `POST /topics`、`PUT /topics/{id}`、`DELETE /topics/{id}` 管理员；整条替换；重复 id `409` `CONFLICT`
- [ ] 热改：改正文 / 验收标准下次读取即生效；`acceptance[].text` 原文是判定键，改原文旧判定不计数
- [ ] `gate` 语义与评分规则第四项、`EvidenceRequirement.gate` 对齐

### 报考扩展

- [ ] `Application` 增 `topic`、`plan`、`revision`；状态机：`submitted` / `reviewing` / `revision` / `approved` / `delivered` / `evaluating` / `passed` / `rejected`
- [ ] `POST /applications`：`topic` 必填（存在且 open）；`plan` 按 `topic.mode` 校验；同 `email` + `topic` 重复提交返回 `200` 既有记录（首次 `201`）
- [ ] `PUT /applications/{id}/plan?token=`：仅 `revision` 可重提，`revision` ≤ 3，状态回 `submitted`
- [ ] `GET /applications` 过滤扩展 `?topic=&status=&mode=`；`PUT /applications/{id}` 仅改 `status` / `review_note`（审核 / 立项 / 驳回）
- [ ] 旧记录兼容：`accepted` 按 `approved` 读取；旧 `mode` / `work_plan` 兼容读取

### 交卷

- [ ] 新增 `submissions` 集合；`Submission`（id / application / topic / round / deliverables / summary / submitted_at）
- [ ] `POST /applications/{id}/submissions?token=`：本人交卷；仅 `approved` / `delivered` 可交（否则 `409`）；`deliverables` 至少一项且必交类型齐（否则 `400`）；`summary` 必填；round 自增；状态置 `delivered`
- [ ] `GET /applications/{id}/submissions`：本人（token）或管理员；按 round 升序

### 评审

- [ ] 新增 `evaluations` 集合；`Evaluation`（checks / scores / gate / conclusion / history / evaluated_at）
- [ ] `PUT /applications/{id}/acceptance`：管理员逐条落判定（criterion = acceptance 原文）；仅 `delivered` / `evaluating`；首次置 `evaluating`；改判追加 history
- [ ] `PUT /applications/{id}/evaluation`：scores 非空 + gate + conclusion；闸门硬规则（gate 项未过或 gate.passed=false 时 conclusion 不可 passed）；置 `passed` / `rejected`
- [ ] `GET /applications/{id}/evaluation`：管理员全量含 history；本人仅在结论已出后读逐条结果与结论（不返回 history / 内部备注）
- [ ] 结论不自动合并候选人档案；内部通过既有 `POST/PUT /candidates` 追加 `Record`（type 与 `Position.evidence.record_types` 对齐）

### 工程

- [ ] 错误状态码补 `409` `CONFLICT`（状态门槛 / 重复 id）；错误体形状不变
- [ ] `file` / `oss` 两驱动同形覆盖新集合；不改存量对象布局
- [ ] 网关路由登记与实现同批（见 API 参考网关表）；`docs/api-references/provider.md` 同步
- [ ] 测试：topics / applications 扩展 / submissions / evaluations 各一组；门槛与闸门断言；`gofmt -l` 空，`go build/vet/test` 全绿

## 待定

- 课题正本用 `topics` 集合还是沿用 positions 的 OSS 单对象（当前按集合；两者都热读）
- 多人评审：是否允许多个评审员各落判定，history 的 `by` 区分到人
- 交卷附件是否由 Provider 代管（当前只收 URL，不代存文件）

## 不做的事

- 不自动合并 application 与 candidate；不判岗位证据匹配
- 不做多租户、计费与配额；不存题面在代码 / 种子
- 不提供修改 / 删除交卷与评审历史的接口（历史只追加）

## 验收判据

- 本地与线上各走一遍：出题 → 匿名读题 → 报考（幂等）→ 方案驳回 / 重提（≤3）→ 立项 → 交卷（必交校验）→ 逐条验收 → 档位 + 闸门 + 结论 → 结果回读
- 门槛断言：未立项交卷 `409`、未知 criterion `400`、闸门未过 conclusion passed `400`、改判 history 累加
- 无令牌打管理口 `401`；非 admin `403`；身份云不可用 `502`
- `provider/v0.3.0` tag 与 `/healthz` version 同号，网关 `GET /qtrecurit/topics` 200
