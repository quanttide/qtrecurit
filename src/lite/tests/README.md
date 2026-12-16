# 集成测试

按**候选人的真实行为**驱动整个 App：打开地址 → 读屏 → 点链接/页签/返回 → 断言屏幕换成了什么。

与 `src/` 下的两份测试分工，同一件事只写一处：

| 位置 | 边界 | 回答的问题 |
|---|---|---|
| `src/models/assessment.test.ts` | 契约与内容 | 数据对不对：文件名与 `name` 是否一致、结构计数、文字是否与 site 正本逐句相同 |
| `src/models/evidence.test.ts` | 证据匹配 | 记录类型命中、闸门统计、记录复用 |
| `src/App.test.tsx` | 冒烟 | 每条路由白不白屏、页签与压入页的显隐 |
| **本目录 `tests/`** | **集成：一条完整动线** | 候选人按顺序点下去通不通：入口进得去、返回回得来、错链不白屏 |

## 分层设计

| 层 | 文件 | 职责 |
|---|---|---|
| 基础层 | `support/user.tsx` | 挂载整个 App，暴露 `openApp / see / click / type / clickBack / tabs / headings / href / url` |
| 测试夹具 | `setup.ts` | 默认拦截网络：`/positions`、`/positions/{id}`、`/me` 返回示例数据，测试不连线上 Provider |
| 用例层 | `user-journey.test.tsx` | 接入考核台、证据缺口下一步、帮助页入口与我的 |
| 用例层 | `assessment.test.tsx` | 保存凭证自动接入、无效/过期、未定岗、岗位不可用、缺闸门、待明确、更换目标岗位、提交证据 |
| 用例层 | `positions.test.tsx` | 岗位页签读取 Provider 列表、分组展示与失败态 |
| 用例层 | `deep-link.test.tsx` | 深链直达、转发链接、打错地址 |

下层不依赖上层，用例只调基础层。

## 用例只按用户看得见的东西操作

`support/user.tsx` 全部走可访问角色（链接 / 按钮 / 标题）与屏幕文字，**不出现 class 名、data 载荷路径与路由常量**（`url()` 只读地址栏）。于是：

- 改样式、改组件层级、改文件结构 → 测试不动；
- 改动线（入口删了、返回没了、页签该藏不藏）、改文案（标题与正文对不上）→ 测试红。

文字匹配取**子串**（用户不会因为标点差异找不到内容），找不到时把当前可点的东西全列出来，方便定位。

## 跑法

```bash
npm test          # vitest run，含本目录
```

依赖：`@testing-library/react` + `@testing-library/user-event`（jsdom 里模拟真实点击），不起浏览器、不起服务端；考核台与岗位页签的 Provider 请求由 `setup.ts` 用假响应拦截，真浏览器那层见仓库根 `tests/` 的端到端测试。
