# ROADMAP — qtrecurit

qtrecurit 从「投递简历」升级为「回答问题」的课题考试系统：甲方（量潮）出课题，考生报考—交卷，评审按验收清单逐条判定、给档位与闸门，结果沉淀候选人档案与岗位证据。设计参考 qtclass（内容与进度分离、匿名读题、报名幂等）与 qtconsult（四段契约 + 验收清单、认领幂等、判定只追加、阶段门槛、工作项投影）。

> 本文件只写**正式版**的范围与验收；预发布晋级（alpha → beta → rc → 正式版）见 [TODO.md](TODO.md)。各 scope 的正式版路线见各自 `ROADMAP.md`，预发布见各自 `TODO.md`。

## 现状基线

| scope | 目录 | 当前版本 | 现状 |
|:--|:--|:--|:--|
| 主 scope（root） | `.` | `v0.1.0-rc.1`（`Unreleased` 累积） | 无课题考试；文档与发布编排 |
| provider | `src/provider` | `provider/v0.2.0` | 申请 API（四态）、候选人档案、岗位；无课题 / 交卷 / 评审 |
| lite | `src/lite` | `lite/v0.2.0-alpha.3` | 应聘（人才端原型）/ 申请表 / 我的（查询凭证）/ 履历 / 设置；帮助页静态 |
| studio | `src/studio` | `studio/v0.2.0` | 考核标准 + 候选人空态；静态载荷 |
| site | `src/site` | `site/v0.4.2` | 招聘门户；考核页为考核文字正本；岗位正本在仓内 |
| cli | `src/cli` | `cli/v0.1.1` | 数据采集管道：report / refer / inbox sync |
| tests | `tests/` | `tests/v0.1.0-alpha.2` | provider / lite 端到端 |

## 本版：`0.2.0` 正式版（课题考试系统）

主 scope 正式版以课题考试闭环为范围（`v0.1.0` 线止于 `rc.1`，由 `0.2.0` 线收口）。各端独立发版，版本收口如下：

| scope | 本版正式版 | 对应内容 | 预发布线（见该 scope TODO.md） |
|:--|:--|:--|:--|
| 主 scope（root） | `v0.2.0` | 跨端收口、文档、网关 / 部署、发布验收 | `v0.2.0-alpha.N` → `-beta.N` → `-rc.N` |
| provider | `provider/v0.3.0` | 课题 / 报考扩展 / 交卷 / 评审四组契约 | `provider/v0.3.0-alpha.N` → `-beta.N` → `-rc.N` |
| lite | `lite/v0.3.0` | 课题列表与详情、报考、交卷、我的考试 | `lite/v0.3.0-alpha.N` → `-beta.N` → `-rc.N` |
| studio | `studio/v0.3.0` | 评审队列、评审详情、报考管理、候选人档案 | `studio/v0.3.0-alpha.N` → `-beta.N` → `-rc.N` |
| site | `site/v0.5.0` | 考核机制改写、在招课题入口 | `site/v0.5.0-alpha.N` → `-beta.N` → `-rc.N` |
| cli | `cli/v0.2.0` | 课题契约维护命令 | `cli/v0.2.0-alpha.N` → `-beta.N` → `-rc.N` |
| tests | `tests/v0.1.0` | 课题考试端到端场景 | `tests/v0.1.0-alpha.N` → `-beta.N` → `-rc.N` |

### 产品能力（正式版范围）

- **课题契约（Topic）**：甲方出题的题面正本在 Provider 数据面（`GET /topics` 匿名可读 open，管理员写），带四段正文、验收清单（`acceptance`，原文为判定键、`gate` 为闸门）、交付物要求、招考窗口与名额；改题热生效不发版。
- **报考（Application 扩展）**：关联 `topic` 与统一 `plan`，同 email+topic 幂等；状态机覆盖方案审核（`submitted` / `reviewing` / `revision` / `approved`）、交卷（`delivered`）、评审（`evaluating`）、结果（`passed` / `rejected`）；驳回可重提方案，迭代不超过 3 次。
- **交卷（Submission）**：立项后交卷，交付物 + 过程说明；轮次追加不覆盖；未立项不能交卷、必交类型缺失拒绝。
- **评审（Evaluation）**：按验收标准逐条判（追加 `history` 不覆盖），维度档位 + 闸门 + 结论；闸门未过整体不通过；结论不自动合并候选人档案。
- **结果与档案**：结论写入 `Candidate.records`（内部操作，不自动合并），记录类型与 `Position.evidence.record_types` 对齐；岗位证据匹配仍在消费端判断。
- **前端**：Lite 落地改为课题列表 / 详情、报考、交卷、我的考试；Studio 改为评审工作台（队列 / 详情 / 报考管理 / 候选人，工作项投影不存状态）；Site 讲机制并给在招课题入口；CLI 维护课题契约。
- **文档**：`docs/api-references/provider.md` 与各 scope 对应 API / 界面参考同步（lite / studio / site / cli）。

### 工程

- [ ] 网关登记新路由（topics、`/applications/{id}/plan`、submissions、acceptance、evaluation）并部署；`manifests/terraform` 注入不变。
- [ ] Provider 存储集合：`topics`、`submissions`、`evaluations` 与扩展后的 `applications`；`file` / `oss` 两驱动同形。
- [ ] 身份与权限：管理员 `role=admin` 不变；考生本人凭查询凭证（`?token=`）读写，0.3.0 线保留身份云登录接入后的兼容。
- [ ] 发布纪律照旧：版本三件套同号、不删除已发布版本、预发布用 `-alpha.N` / `-beta.N` / `-rc.N`。

## 不做的事

- 不做多租户与商业化计费；不做新门户（Site / Lite / Studio 三角色不变）。
- 不做客观题自动阅卷与题库检索；课题是项目制，评审由人落判定。
- 不自动把报考合并进候选人档案；合并仍由内部决定。
- 不在 Site / Lite 源码里存题面正本（课题正本只在 Provider 数据面）。
- 不做客户端伪造状态：没有交付物不显示评审中，没有评审不显示通过。

## 验收判据

- 经网关真打一遍完整链路：出题 → 匿名读题 → 报考（幂等）→ 方案审核 / 重提 → 立项 → 交卷（必交齐）→ 逐条验收 + 档位 + 闸门 → 结论；每步状态码与读回内容贴出。
- 门槛与不变量：未立项交卷 `409`；无交付物评审 `409`；闸门未过结论不可 `passed`；改判追加 `history`；改验收原文旧判定失效。
- 各端正式版 tag 上线并可回读（provider `/healthz` version 与 tag 同号，站点 / Studio / Lite 200，网关路由通）。
- 文档：`docs/api-references/` 各 scope 参考与实现一致，正式版范围无「草案 / 未实现」字样；测试全绿。
