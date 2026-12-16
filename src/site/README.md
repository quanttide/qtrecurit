# qtrecurit Site

量潮招聘官网（对外招聘门户）：招聘启事与招聘数据的公开窗口。招聘的主语是雇主——每个雇主有独立页面，简介、岗位与应聘方式讲清楚，链接可直接转发。

## 定位

- **招聘启事**：按雇主与就业类型双维度导流的岗位一览、考核机制、简历与求职信要求
- **给候选人的入口**：首页给出通向 Lite 考核台（候选人完整站）的入口；site 与 lite 的分工对齐 qtclass——site 公开门户给入口，lite 候选人完整站
- 官网（qtweb）「加入我们」页面跳转至此，不再内嵌维护招聘内容

## 页面

| 路由 | 内容 |
|------|------|
| `/` | 招聘门户：量潮和它的朋友们的入口，按就业类型与雇主导流，通向 lite 考核台 |
| `/positions` | 全部在招岗位（按雇主分组），支持 `?type=全职/实习/兼职` 筛选 |
| `/positions/assessment` | 考核方式详情（三级漏斗与考核机制，考核文字正本） |
| `/positions/application` | 简历与求职信要求（报名方式与投递材料正本） |
| `/employers` | 雇主卡片（简介、在招岗位数） |
| `/employers/:employerId` | 雇主独立页：简介、在招岗位与应聘方式，可转发 |

数据当前为仓内静态：`src/site/src/data/positions.ts`（岗位，广告面正本，含 `id`）、`employers.ts`（雇主）。岗位广告面由 `scripts/sync-provider-data.mjs` 同步到 Provider 种子并上传 OSS，供 Lite 的岗位页签读取；改岗位信息后跑一次同步。规划见 `docs/dev-guide/roadmap.md` 与 `doc/index.md`。

## 开发

```bash
npm install
npm run dev      # 本地开发
npm run build    # 生产构建
npm run lint     # ESLint 检查
```
