# Changelog

## [Unreleased]

### 修正

- 支持资源节删除「课堂学员与招聘申请者共用同一套考核方式，只在分数线上有所区别」——该口径已废弃，已改为分级；与 site 考核页同步（site 0.4.0 仍带此句，待补发）

## [0.1.0] - 2026-11-28

### 新增

- 新增 `src/lite` 求职者端（v0 静态考核台）：页签三页（考核台 / 评分 / 我的）与压入三页（考核过程 / 教学实习 / 投递材料），三级漏斗、五步流程、评分四项（第四项为必须通过的闸门）与投递要求逐句取自 site 考核页与报名页
- 契约静态先行：`src/models/assessment.ts` 定 `Section / Block / Item / Tier`，内容落 `data/assessment/` 一文件一小节；测试逐句比对 site 正本，`name` 与文件名不一致时载入被过滤并由测试兜住
- 集成测试 `tests/`：基础层 `support/user.ts` 挂载整个 App、只暴露用户看得见的动作，用例层走完整候选人动线、考核台五个入口与深链/错链；新增 devDep `@testing-library/user-event`
