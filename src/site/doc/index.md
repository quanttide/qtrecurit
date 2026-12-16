# qtrecurit Site 页面与组件规划

qtrecurit Site 是**对外招聘门户**——招聘启事与招聘数据的公开窗口。招聘的主语是雇主：每个雇主有独立页面，链接可直接转发；首页给候选人一个通向 lite 考核台的入口。

## 页面

| 页面 | 路由 | 内容 |
|------|------|------|
| 招聘首页 | `/` | 量潮和它的朋友们的招聘入口，按就业类型与雇主导流；通向 lite 考核台 |
| 岗位一览 | `/positions` | 全部在招岗位（按雇主分组），支持 `?type=全职/实习/兼职` 筛选 |
| 考核方式 | `/positions/assessment` | 三级漏斗与考核机制（考核文字正本） |
| 报名要求 | `/positions/application` | 报名方式、简历与求职信要求（报名文字正本） |
| 雇主列表 | `/employers` | 雇主卡片（简介、在招岗位数） |
| 雇主独立页 | `/employers/:employerId` | 单个雇主简介、在招岗位与应聘方式，可转发 |

## 数据

- `src/site/src/data/positions.ts`：岗位（`id` / `name` / `employment` / `category` / `duty` / `employerId` / `salary`）；广告面正本，经 `scripts/sync-provider-data.mjs` 同步到 Provider 种子
- `src/site/src/data/employers.ts`：雇主（`id` / `name` / `intro` / `applyEmail` / `subjectFormat`）
- 当前为仓内静态数据；规划中的线上投递/状态查询与多租户页面见 `doc/screens/`（已暂缓，投递仍为邮件）

## 组件

- 布局与路由：`src/App.tsx`（导航：首页 / 岗位 / 考核 / 雇主）
- 页面：`src/pages/`（`Home` / `Positions` / `Assessment` / `Application` / `Employers` / `Employer`）
