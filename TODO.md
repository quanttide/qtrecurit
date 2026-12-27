# TODO — 0.2.0 线预发布晋级

本文件是主 scope 的**预发布版本**推进线；正式版范围见 [ROADMAP.md](ROADMAP.md)。各 scope 的预发布细节在其 `TODO.md`：provider（0.3.0 线）、lite（0.3.0 线）、studio（0.3.0 线）、site（0.5.0 线）、cli（0.2.0 线）、tests（0.1.0 线）。

版本序列：`v0.2.0-alpha.N` → `v0.2.0-beta.1` → `v0.2.0-rc.1` → `v0.2.0`。每段判据达到才升下一段；同段无破坏性变更走 `alpha.N` 递增，不跳号。

## 起点

已发：`provider/v0.2.0`、`lite/v0.2.0-alpha.3`、`studio/v0.2.0`、`site/v0.4.2`、`cli/v0.1.1`、`tests/v0.1.0-alpha.2`。root 最高 tag 为 `v0.1.0-rc.1`（0.1.0 线不再单独收口）；0.2.0 线从 `v0.2.0-alpha.1` 起。

## alpha 段（按 P0–P2 推进）

- [ ] **P0 题目契约**：provider `topics` 模型与 `GET /topics`（open 匿名、admin 全量）+ 写接口；lite 课题列表 / 详情；cli `topic` 命令；docs provider 课题节。版本：`provider/v0.3.0-alpha.1`、`lite/v0.3.0-alpha.1`、`cli/v0.2.0-alpha.1`、`v0.2.0-alpha.1`
- [ ] **P1 报考**：provider Application 扩 `topic` / `plan` / 状态机 / 幂等 / `PUT /applications/{id}/plan`；lite 报考页（`/apply`）与我的状态。版本：`provider/v0.3.0-alpha.2`
- [ ] **P2 交卷**：provider `submissions` + 状态门槛（`409`）；lite `/submit` 与我的考试；tests 端到端链路（本地 `file` 驱动）。版本：`provider/v0.3.0-alpha.3`、`lite/v0.3.0-alpha.2`、`tests/v0.1.0-alpha.3`
- [ ] 文档：`docs/api-references/provider.md` 课题 / 报考 / 交卷 / 评审契约与各 scope 参考同步

**升 beta 判据**：P0–P2 三组接口在本地 `file` 驱动跑通；`GET /topics` 匿名只出 open；幂等与 `409` 门槛断言过；docs 不再把草案当现行；网关登记表与实现同批提交。

## beta 段（P3 评审 + 入口）

- [ ] **P3 评审**：provider `evaluations`（`checks` / `scores` / `gate` / `conclusion` / `history`、闸门硬规则）；studio 评审队列 + 评审详情（写 acceptance / evaluation）+ 工作项投影；site 考核页改写与在招课题入口。版本：`provider/v0.3.0-beta.1`、`studio/v0.3.0-beta.1`、`site/v0.5.0-beta.1`、`v0.2.0-beta.1`
- [ ] 候选人档案：studio 读 / 写 `candidates` records（不自动合并 application）
- [ ] 端到端真跑一遍（本地 `file` 驱动 + 线上真桶各一次）：出题 → 报考 → 重提 → 立项 → 交卷 → 评审 → 结果
- [ ] 网关登记（`/topics*`、`/applications/{id}/plan`、`/submissions`、`/acceptance`、`/evaluation`）并 `DeployApi`
- [ ] 文档与部署：各 scope README / `docs/api-references/` 同步；terraform / 部署配置复核

**升 rc 判据**：beta 段全完成；接口形状冻结（路径、字段、错误码只许缺陷修复与文档改动）；线上回读各端 200、provider version 与 tag 同号。

## rc 段（P4 身份与结果）

- [ ] **P4 身份与结果**：lite 接 qtcloud-auth 登录；provider 本人交卷 / 结果读同时兼容身份云与查询凭证；结果页（推荐信 / 岗位证据展示）与岗位匹配展示。版本：`provider/v0.3.0-rc.1`、`lite/v0.3.0-rc.1`、`studio/v0.3.0-rc.1`、`site/v0.5.0-rc.1`、`cli/v0.2.0-rc.1`、`tests/v0.1.0-rc.1`、`v0.2.0-rc.1`
- [ ] 接口、字段、错误码冻结（从 rc.1 起宣布冻结）
- [ ] 各端 CHANGELOG 收口到 rc.1，版本号与 tag 三处同号
- [ ] 平台仓应用表的版本列同步（如有）
- [ ] 观察期无阻塞缺陷

**阻塞缺陷口径（任一即阻塞，出现就修，修完重新起算）**：

1. 端位线上不可用——站点、Lite、Studio 打不开，网关或函数 5xx。
2. provider `/healthz` version 与 tag 不同号。
3. 门槛漏——未立项能交卷、无交付物能评审、闸门未过却 passed；或幂等失效产生重复报考。
4. 改判擦掉旧判定（`history` 被覆盖）；或改验收原文后旧判定仍被计数。
5. 文档把「没做」写成「已做」——正式版范围内的能力有「草案 / 未实现」字样。

**观察期**：从 `v0.2.0-rc.1` 上线起满七天，阻塞缺陷为零，并真跑一遍自举（出题 → 匿名读题 → 报考 → 交卷 → 评审 → 结果）。两条都满足即可置 `v0.2.0`。

## 正式版 `v0.2.0`

- [ ] 各端正式 tag：`v0.2.0`、`provider/v0.3.0`、`lite/v0.3.0`、`studio/v0.3.0`、`site/v0.5.0`、`cli/v0.2.0`、`tests/v0.1.0`
- [ ] 线上回读：各端 200、provider `/healthz` version 与 tag 同号、网关端点通
- [ ] 仓根 CHANGELOG `[Unreleased]` 收口；平台仓应用表同步（如有）

## 待定（需要拍板）

- `lite/v0.2.0` 线（人才端原型）是否先单独出正式版，还是直接进入 0.3.0 线（本计划按 0.3.0 线收口）
- 遗留 `v0.1.0-rc.1` 线是否补记一条「由 0.2.0 收口」的 CHANGELOG 说明
- 查询凭证与身份云登录并行保留多久（建议至少保留到 0.3.0 正式版后一个版本）
