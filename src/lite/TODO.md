# TODO — lite 0.3.0 预发布

正式版范围见 [ROADMAP.md](ROADMAP.md)。当前基线 `lite/v0.2.0-alpha.3`。

版本序列：`0.3.0-alpha.1` → `0.3.0-alpha.2` → `0.3.0-beta.1` → `0.3.0-rc.1` → `0.3.0`。

## alpha 段

- [ ] `lite/v0.3.0-alpha.1` — P0 + P1：课题列表 / 详情（`GET /topics`）、页签与路由调整（课题 / 履历 / 设置；含 `/topics/:id`）、`/apply` 报考（topic + plan，`POST /applications`）；`docs/api-references/lite/exam.md`；单测 / 集成测试
- [ ] `lite/v0.3.0-alpha.2` — P2：`/submit` 交卷（`POST submissions?token=`）、`/mine` 我的考试（状态 stepper、submissions、revision 重提 `PUT plan`）；测试

**升 beta 判据**：课题 → 报考 →（驳回重提）→ 立项 → 交卷链路在本地 / 线上可用；三态齐（加载 / 出错 / 空）；深链可用。

## beta 段

- [ ] `lite/v0.3.0-beta.1` — P3 + P4：评审结果展示（`GET evaluation?token=`，逐条结果与结论）、登录接入 qtcloud-auth、帮助页口径更新；测试与 build
- [ ] 390px 与桌面真浏览器复核；失败态与接口错误文案

**升 rc 判据**：beta 两项完成；接口形状冻结只改缺陷；线上部署后回读。

## rc 段

- [ ] `lite/v0.3.0-rc.1` — 接口 / 文案冻结；观察期七天无阻塞缺陷
- [ ] `npm run lint && npm test && npm run build` 全绿；线上回读

## 正式版 `0.3.0`

- [ ] tag `lite/v0.3.0`；部署 `lite.recurit.quanttide.com`；CHANGELOG 收口
