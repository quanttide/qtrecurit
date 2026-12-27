# ROADMAP — qtrecurit tests

当前版本 `tests/v0.1.0-alpha.2`（`tests/v0.1.0-alpha.2`）：provider API 与 lite e2e。本版补课题考试端到端场景，成为正式版 `0.1.0`。

> 正式版范围见本文件；预发布见 [TODO.md](TODO.md)。

## 本版：`0.1.0` 正式版（课题考试端到端）

- [ ] 新场景：出题（`POST /topics`）→ 匿名读题（`GET /topics`）→ 报考（`POST /applications`，幂等）→ 方案驳回 / 重提（`PUT /applications/{id}/plan`，≤3）→ 立项（`PUT applications` status=approved）→ 交卷（`POST submissions`）→ 逐条验收（`PUT acceptance`）→ 档位 / 闸门 / 结论（`PUT evaluation`）→ 结果读取（`GET evaluation`）
- [ ] 断言：未立项交卷 `409`；无交付物 / 未知 criterion `400`；闸门未过 conclusion passed `400`；改判追加 history；改 acceptance 原文旧判定失效；未授权管理口 `401` / `403`
- [ ] 保留现行 `test_provider_api.py`、`test_lite_provider_e2e.py`、`test_data_pipeline.py` 并同步新契约
- [ ] 本地 `file` 驱动全链路 + 可选线上真栈运行
- [ ] `pytest` 全绿

## 待定

- e2e 是否起本地 Gateway 模拟（或直连 provider）
- 身份云登录场景（P4）是否纳入 tests

## 不做的事

- 不替代各 scope 单测；不测 UI 像素

## 验收判据

- 本地 `pytest` 全绿；新场景每步状态码 / 读回对齐断言；线上真栈一轮通过（beta+）
