# ROADMAP — qtrecurit Site

> 课题考试系统（site 0.5.0 线）的规划已迁至 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope site`，正式版 `qtcloud-devops plan show -v v0.5.0 --repo qtrecurit --scope site`）；本文保留现行历史说明与既有后续项。

qtrecurit Site 是**对外招聘门户**：招聘启事（岗位、考核、报名方式）与招聘数据的公开窗口。招聘的主语是雇主——每个雇主有独立页面，简介、岗位与应聘方式讲清楚，链接可直接转发。

与 lite 的分工对齐 qtclass（2026-12-08）：site 是公开门户，给候选人一个通向 lite 考核台的入口；lite 是候选人自己这一侧的完整站，考核全流程站内点得进去、不跳外部；studio 是考核者工作台；provider 是数据服务端。

## 现状

- 静态数据：`src/site/src/data/positions.ts`（17 个岗位）与 `employers.ts`（量潮科技、量潮实训基地），改岗位要发版
- 考核页 `/positions/assessment` 与报名页 `/positions/application` 是考核文字正本（lite 与 studio 的考核载荷由此同步）
- 首页已有通向 lite 考核台的入口；投递仍为邮件（`hr@quanttide.com`）
- 页面地图见 `doc/index.md`

## 后续

- 岗位数据接 Provider 只读 API `GET /positions`（Provider v0.1.0-beta.1 已提供；站点改为读接口后，岗位维护不再发版）
- 线上投递与投递状态查询：设计规划见 `doc/screens/`（已暂缓）
- 多租户前台与信用披露：随商业模式一并暂缓，多租户后端路线不再作数

## 技术约定

- React + Vite；页面渲染依赖仓内数据文件
- 考核与报名文字以本仓源码为正本，lite/studio 载荷同步自此
