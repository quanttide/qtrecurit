# TODO — studio 0.3.0 预发布

正式版范围见 [ROADMAP.md](ROADMAP.md)。当前基线 `studio/v0.2.0`。

版本序列：`0.3.0-alpha.1` → `0.3.0-alpha.2` → `0.3.0-beta.1` → `0.3.0-rc.1` → `0.3.0`。

## alpha 段

- [ ] `studio/v0.3.0-alpha.1` — 接 Provider 服务与登录：applications / submissions / topics 读；评审队列与报考管理骨架（空态、错误态、筛选）
- [ ] `studio/v0.3.0-alpha.2` — 评审详情写：acceptance 逐条判定、evaluation 档位 / 闸门 / 结论；提交门槛与错误显示；候选人文书读

**升 beta 判据**：队列与评审写入本地 / 线上可用；闸门与 blocked 规则显示正确；`flutter analyze/test` 绿。

## beta 段

- [ ] `studio/v0.3.0-beta.1` — 工作项投影与风险（blocked / overdue / dueSoon）、候选人文书记录写（`PUT candidates`）、考核标准口径更新
- [ ] 线上真栈验证（登录 → 队列 → 评审 → 结论）

**升 rc 判据**：beta 完成；接口冻结只改缺陷。

## rc 段

- [ ] `studio/v0.3.0-rc.1` — 观察期无阻塞缺陷；`flutter build web` 产物上线回读

## 正式版 `0.3.0`

- [ ] tag `studio/v0.3.0`；部署 `studio.recurit.quanttide.com`；CHANGELOG 收口
