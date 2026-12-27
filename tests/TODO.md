# TODO — tests 0.1.0 预发布

正式版范围见 [ROADMAP.md](ROADMAP.md)。当前基线 `tests/v0.1.0-alpha.2`。

版本序列：`0.1.0-alpha.3` → `0.1.0-beta.1` → `0.1.0-rc.1` → `0.1.0`。

## alpha 段

- [ ] `tests/v0.1.0-alpha.3` — 课题 → 报考 → 重提 → 立项 → 交卷场景（本地 `file` 驱动）；门槛 / 幂等断言；同步既有测试

**升 beta 判据**：本地全链路通过；断言覆盖门槛与历史追加。

## beta 段

- [ ] `tests/v0.1.0-beta.1` — 评审场景（acceptance / evaluation / 闸门 / 结果读取）+ 线上真栈一轮

**升 rc 判据**：全场景通过；场景脚本 / CI 稳定。

## rc 段

- [ ] `tests/v0.1.0-rc.1` — 观察期无阻塞缺陷

## 正式版 `0.1.0`

- [ ] tag `tests/v0.1.0`；CHANGELOG 收口
