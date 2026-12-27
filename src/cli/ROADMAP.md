# ROADMAP — qtrecurit CLI

当前版本 `0.1.1`（`cli/v0.1.1`）：数据采集管道（report / refer / inbox sync）。铁律「流程入手册，资产入代码」不变：不编码考试流程。

本版新增课题契约维护命令（数据资产），不碰交卷 / 评审流程（留在 Provider 与 Studio）。

> 正式版范围见本文件；预发布见 [TODO.md](TODO.md)；命令与 API 对应见 [docs/api-references/cli.md](../../docs/api-references/cli.md)。

## 本版：`0.2.0` 正式版（课题契约维护）

- [ ] 新增 `qtrecurit topic get / list / create / update / delete`（五动词对齐 qtconsult solution）：
  - `get <id>` / `list [--status=open|draft|closed|all] [--mode=] [--direction=]`
  - `create <file.json>` / `update <id> <file.json>`（整条替换） / `delete <id>`
- [ ] Provider 基址与身份：`QTRECURIT_PROVIDER_URL`（默认 `https://api.quanttide.com/qtrecurit`）、`QTRECURIT_AUTH_URL`（默认 `https://api.quanttide.com/qtcloud-auth`）、`QTRECURIT_TOKEN` 或共享登录状态；写操作要身份云令牌
- [ ] 错误口径与 Provider 同形（`400 VALIDATION_ERROR` / `404 NOT_FOUND` / `409 CONFLICT` / `401` / `502`）
- [ ] 现有 report / refer / inbox sync 保留不变（不编码具体考试流程）
- [ ] README 与 `docs/api-references/cli.md` 同步；`cargo test && cargo build` 绿

## 待定

- 课题 JSON 是否支持 `-` stdin 输入与 `--dry-run` 预检
- `report` 是否加课题维度统计（先不做，等有数据）

## 不做的事

- 不做答卷提交 / 评审命令（流程不进代码）
- 不新做账号体系（复用身份云）

## 验收判据

- `qtrecurit topic get <id>` 读公开课题；带令牌 create / update / delete 成功并回读一致；无令牌写 401；字段不合法 400
- 版本三件套同号（Cargo.toml / CHANGELOG / tag）；`cargo test` 绿
