# TODO — cli 0.2.0 预发布

正式版范围见 [ROADMAP.md](ROADMAP.md)。当前基线 `cli/v0.1.1`。

版本序列：`0.2.0-alpha.1` → `0.2.0-beta.1` → `0.2.0-rc.1` → `0.2.0`。

## alpha 段

- [ ] `cli/v0.2.0-alpha.1` — `topic` 五命令 + provider / 身份配置 + 错误映射；单测 / 集成；README / `docs/api-references/cli.md`

**升 beta 判据**：五命令真打 Provider（本地与线上）通过；无令牌写 401；`cargo test` 绿。

## beta 段

- [ ] `cli/v0.2.0-beta.1` — 线上回读、错误态与边界（无 id、重复 id 409、整条替换）；文档收口

**升 rc 判据**：beta 完成；命令形状 / 输出冻结。

## rc 段

- [ ] `cli/v0.2.0-rc.1` — 观察期；`cargo build` 产物与 tag 一致

## 正式版 `0.2.0`

- [ ] tag `cli/v0.2.0`；crates.io / GitHub Release；CHANGELOG 收口
