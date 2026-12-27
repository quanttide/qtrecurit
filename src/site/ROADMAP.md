# ROADMAP — qtrecurit Site

当前版本 `0.4.2`（`site/v0.4.2`）：招聘门户（首页 / 岗位 / 考核 / 报名 / 雇主）；岗位广告面正本 `src/site/src/data/positions.ts`；考核页 `/positions/assessment` 为考核文字正本。本版配合课题考试系统：考核页讲机制、给在招课题入口；题面正本移 Provider，不在 Site 复制。

> 正式版范围见本文件；预发布见 [TODO.md](TODO.md)；页面与数据源见 [docs/api-references/site.md](../../docs/api-references/site.md)。

## 本版：`0.5.0` 正式版（课题机制与入口）

- [ ] 考核页 `/positions/assessment` 改写为课题考试机制说明（甲乙方 / 报考 / 交卷 / 评审 / 结果口径），不再承载题面正本（题面在 Provider topics）
- [ ] 首页 / 考核页新增「在招课题」入口：读 Provider `GET /topics`（公开 open）或导流 Lite 课题列表；展示失败不白屏
- [ ] 岗位广告面字段仍在 `positions.ts` 正本；课题正本不落 Site 源码
- [ ] 报名页 `/positions/application` 口径与课题报考对齐（不再只讲邮件报名；指向 Lite 报考）
- [ ] `docs/dev-guide/roadmap.md` 与 README 同步现行；无失效链接
- [ ] `npm run lint && npm test && npm run build` 绿

## 待定

- 在招课题入口是 Site 内展示列表（读 API）还是只做外链到 Lite（建议入口到 Lite 课题列表，Site 只展示机制）
- 考核页旧文字与 Lite 帮助页镜像关系（课题正本 Provider 后，规则说明以哪边为正本）

## 不做的事

- 不做报考 / 交卷 / 评审入口（在 Lite / Studio）
- 不把题面正文写进 Site 静态数据
- 不做多租户 / 商业化页面

## 验收判据

- 首页与考核页可进入课题列表（或 Lite 课题页）；接口失败有错误态
- 岗位数据与 Provider 同步口径不变；`npm run lint/test/build` 绿；线上 200
