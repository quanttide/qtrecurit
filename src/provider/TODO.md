# TODO — provider 0.3.0 预发布

正式版范围见 [ROADMAP.md](ROADMAP.md)。当前基线 `provider/v0.2.0`。

版本序列：`0.3.0-alpha.1` → `0.3.0-alpha.2` → `0.3.0-alpha.3` → `0.3.0-beta.1` → `0.3.0-rc.1` → `0.3.0`。同段无破坏性变更走 `alpha.N` 递增，不跳号。

## alpha 段

- [ ] `provider/v0.3.0-alpha.1` — P0 课题：`Topic` 模型、`topics` 集合、`GET /topics` / `GET /topics/{id}`（匿名 open / 管理员全量）、`POST/PUT/DELETE /topics`、`409` 冲突；测试与 `docs/api-references/provider.md` 课题节
- [ ] `provider/v0.3.0-alpha.2` — P1 报考：`Application.topic/plan/revision`、状态机、幂等 `POST /applications`、`PUT /applications/{id}/plan`、列表过滤扩展；测试与文档
- [ ] `provider/v0.3.0-alpha.3` — P2 交卷：`submissions` 集合、`POST/GET /applications/{id}/submissions`、状态与必交门槛、`409`；测试与文档

**升 beta 的判据**：alpha 三版接口齐；本地 `file` 驱动走通出题 → 报考 → 重提 → 立项 → 交卷；幂等与 `409` 断言过；`go build/vet/test` 全绿；文档无「草案」当现值。

## beta 段

- [ ] `provider/v0.3.0-beta.1` — P3 评审：`evaluations`、`PUT /applications/{id}/acceptance`、`PUT/GET /applications/{id}/evaluation`、闸门硬规则、history 追加；测试与文档
- [ ] 经网关真打一轮（可先指向本地 / 预发）；`/qtrecurit/topics` 等新路由登记表核对

**升 rc 的判据**：评审接口齐、闸门规则有测试、经网关真打一次通过；接口形状冻结（路径 / 字段 / 错误码此后只许缺陷修复与文档改动）。

## rc 段

- [ ] `provider/v0.3.0-rc.1` — P4 身份与结果：本人交卷 / 结果读接身份云登录并兼容查询凭证；全量回读；接口冻结宣布
- [ ] 阻塞缺陷：未立项可交卷、无交付物可评审、闸门未过 passed、改判擦 history、改原文计数旧判定、`/healthz` 与 tag 不同号——任一出现即阻塞，修完重起算
- [ ] 观察期七天无阻塞缺陷

**升正式版判据**：观察期满足；文档无「草案 / 未实现」挂在 0.3.0 能力上。

## 正式版 `0.3.0`

- [ ] tag `provider/v0.3.0`；Docker / FC 切镜像；回读 `/healthz` version 与 tag 同号；网关回读 topics / applications / submissions / evaluation
- [ ] `src/provider/CHANGELOG.md` 收口 `0.3.0`
