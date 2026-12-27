# Site 页面与 API 参考（0.5.0 线目标）

Site 是**对外招聘门户**：招聘启事（岗位、考核、报名方式）与招聘数据的公开窗口。招聘的主语是雇主——每个雇主有独立页面，简介、岗位与应聘方式讲清楚，链接可直接转发。

> 本文件记录现行页面、数据源与 0.5.0 线（课题考试系统）的目标变更；实现进度见 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope site`，正式版 `qtcloud-devops plan show -v v0.5.0 --repo qtrecurit --scope site`）。

## 页面

| 页面 | 路由 | 内容 |
|:--|:--|:--|
| 招聘首页 | `/` | 量潮和它的朋友们的招聘入口，按就业类型与雇主导流；通向 Lite 课题列表 |
| 岗位一览 | `/positions` | 全部在招岗位（按雇主分组），支持 `?type=全职/实习/兼职` 筛选 |
| 考核方式 | `/positions/assessment` | 课题考试机制（现行：三级漏斗与考核机制；0.5.0 线改写为课题机制说明） |
| 报名要求 | `/positions/application` | 报名方式、简历与求职信要求（0.5.0 线对齐课题报考） |
| 雇主列表 | `/employers` | 雇主卡片（简介、在招岗位数） |
| 雇主独立页 | `/employers/:employerId` | 单个雇主简介、在招岗位与应聘方式，可转发 |

## 数据与正本

- `src/site/src/data/positions.ts`：岗位广告面正本（`id` / `name` / `employment` / `category` / `duty` / `employerId` / `salary`）；Provider 岗位数据以此为准。
- `src/site/src/data/employers.ts`：雇主（`id` / `name` / `intro` / `applyEmail` / `subjectFormat`）。
- 考核规则正本：现行 0.4.2 为 `src/site/src/pages/Assessment.tsx`；0.5.0 线起**课题正本移到 Provider 数据面**（`topics`），Site 只保留机制说明，不复制题面正文。

## 0.5.0 目标变更

- 考核页 `/positions/assessment` 讲课题考试机制（甲乙方 / 报考 / 交卷 / 评审 / 结果口径），不再承载题面正本。
- 首页 / 考核页新增「在招课题」入口：读 Provider `GET /topics`（公开只返回 `status=open`）或导流到 Lite 课题列表（`lite.recurit.quanttide.com/`）；接口失败显示错误态，不白屏。
- 报名页 `/positions/application` 与课题报考口径对齐（指向 Lite 报考 `/apply`，不再只讲邮件报名）。
- 岗位广告面字段仍在本仓 `positions.ts` 正本，不变。

## API 对应

| 用途 | 方法路径 | 鉴权 | 说明 |
|:--|:--|:--|:--|
| 在招课题（可选展示 / 计数） | `GET /topics` | 匿名 | 只返回 `status=open`；可带 `mode` / `direction` 过滤 |
| 单条课题（入口深链可选） | `GET /topics/{id}` | 匿名 | 非 open / 未知返回 404 |

基址走网关 `https://api.quanttide.com/qtrecurit`；Site 只读公开口，不调用管理写接口。

## 不做的事

- 不做报考 / 交卷 / 评审入口（在 Lite / Studio）。
- 不把题面正本写进 Site 静态数据；不在 Site 维护 draft / closed 课题。
