# 课题考试界面参考（0.3.0 线目标）

Lite 在 0.3.0 线改为课题考试考生端：底部页签「课题 / 履历 / 设置」，落地页 `/` 是课题列表；考生匿名读题、报考课题、交卷，并在「我的考试」看状态与结果。

> 本文件记 0.3.0 线的目标页面（规划），实现进度见 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope lite`，正式版 `qtcloud-devops plan show -v v0.3.0 --repo qtrecurit --scope lite`）；现行 0.2.0 线界面见 [index.md](index.md)。

地址：<https://lite.recurit.quanttide.com>

页面图约定：方括号是卡片或区块，↓ 是流转方向，★ 是关键标注，星号是当前页签。

## 路由总览

| 路由 | 页面 | 层级 | 进入方式 |
|:--|:--|:--|:--|
| `/` | 课题 | 页签根页 | 打开站点落地 |
| `/topics/:id` | 课题详情 | 压入页 | 课题列表点卡片 |
| `/resume` | 履历 | 页签根页 | 底部页签 |
| `/settings` | 设置 | 页签根页 | 底部页签 |
| `/apply` | 报考 | 压入页 | 课题详情「报考」进入（带 `?topic=` 预填）；可直接访问 |
| `/mine` | 我的考试 | 压入页 | 报考成功 / 课题页「查看我的考试 →」；直接访问 |
| `/submit` | 交卷 | 压入页 | 我的考试「交卷」进入（带 `?application=`）；直接访问 |
| `/process` | 考核过程 | 帮助压入页 | 直接访问 |
| `/scoring` | 评估标准与结果 | 帮助压入页 | 直接访问 |
| `/teaching` | 课堂模式考核标准 | 帮助压入页 | 直接访问 |
| `/materials` | 投递材料 | 帮助压入页 | 直接访问 |
| 其余路径 | 重定向回课题页 | —— | 自动 |

- 底部页签由「应聘 / 履历 / 设置」改为「课题 / 履历 / 设置」；课题详情、报考、我的考试、交卷与四个帮助页都是压入页（隐藏页签）。
- 现行 0.2.0 线的「应聘（人才端原型）/ 申请表」不再是落地页与主流程，见 [talent.md](talent.md)、[applyment.md](applyment.md)。

## 数据来源

- 题面与验收标准只读 Provider：`GET /topics`（匿名只出 `status=open`）、`GET /topics/{id}`；题面不在 `data/assessment`，改题不发版。
- 报考：`POST /applications`（公开，来源受 `QTRECURIT_CORS_ORIGINS` 约束），请求带 `topic` + `plan`；响应 `{ application, queryToken }`。
- 本人读写：凭报名编号 + 查询凭证（`?token=`）读报考、重提方案、交卷、读结果；0.3.0 线 P4 起支持 qtcloud-auth 登录按账号查看，凭证保留兼容。
- 查询凭证不写入 localStorage（与现行「我的」口径一致：凭证相当于查询密码，需用户自己记下）。

## 课题列表 `/`

页签根页，匿名可读。

```text
+--------------------------------------
|  量潮招聘
+--------------------------------------
|  课题
|  按方向 / 模式分组
|  [课题标题                   招考中]
|    一句话说明
|    招考窗口 · 名额
|  [课题标题                   已截止]
|    一句话说明
|    招考窗口
+--------------------------------------
|  *课题    履历    设置
+--------------------------------------
```

- 调 `GET /topics`（可带 `mode` / `direction`）：不传 `status` 时只拿 open；列表按方向或模式分组展示。
- 卡片字段：标题、一句话说明、招考窗口、名额（有则显示）、状态；`closed` 不加「报考」入口。
- 三态齐：加载中骨架、失败提示可重试、空列表提示「暂无在招课题」；不白屏、不渲染假课题。
- 深链 `/topics/:id` 可直接打开。

## 课题详情 `/topics/:id`

压入页。

- 调 `GET /topics/{id}`；非 open 或未知返回 404，页面显示「课题不存在或已下架」并提供回课题列表入口，不猜字段。
- 四段正文按 Markdown 渲染：背景 / 要求 / 支持与分成 / 验收。
- `acceptance` 验收清单逐条列出，`gate: true` 的条目加「闸门」标注（★ 必须通过）。
- `deliverables` 交付物要求列出名称、类型与是否必交。
- 招考窗口与名额展示；窗口外或 `closed` 禁用报考。
- 「报考」按钮进入 `/apply?topic=<id>`。

## 报考 `/apply`

压入页，取代现行申请表。

- `?topic=<id>` 进入时先读课题详情并预填课题；无 `topic` 时给课题选择或回课题列表，不静默提交。
- 基本信息：姓名、邮箱（必填）、学校 / 单位、意向实习类型、意向职务类型、具体岗位。
- `plan`（按 `topic.mode` 校验）：`approach` 必填；`support`（默认「不需要，独立完成」）、`split`、`team`；众包模式加 `expected_referrals`（正整数）。
- 提交 `POST /applications`，body 含 `topic`、基本信息与 `plan`；成功显示「报考已提交」+ 申请编号 + 查询凭证，并提示保存凭证；请求体带上的 `id` / `status` / `review_note` / 时间戳被忽略。
- 幂等：同 email + topic 重复提交返回既有记录与新的 `queryToken`，页面提示「已存在报考记录，使用最新凭证查询」。
- 失败态：`400 VALIDATION_ERROR` 映射中文提示；网络错误 / 500 可重试，不显示假成功。

## 我的考试 `/mine`

压入页。

```text
+--------------------------------------
|  < 我的考试
+--------------------------------------
|  [申请编号] [查询凭证]  [查询考试]
|
|  状态：立项通过（approved）
|  下一步：交卷                              [去交卷]
|
|  课题：数据看板课题
|  方案：两周内访谈需求并交付（第 2 次提交）
|
|  验收进度
|  [✓] 交付物能打开且可复现
|  [ ] 包含客户验收意见            （待评）
|  [★闸门] 三级代表大会一致通过     （待评）
|
|  交卷记录
|  ● 第 1 轮 · 2026-12-27 · [查看]
|
|  评审结果（结论已出后）
|  结论：通过 / 未通过；逐条判定与备注
+--------------------------------------
|  （页签隐藏）
+--------------------------------------
```

- 输入申请编号 + 查询凭证后调 `GET /applications/{id}?token=`、`GET /applications/{id}/submissions?token=`、结论已出后再读 `GET /applications/{id}/evaluation?token=`。
- 状态 stepper / 标签：`submitted` 已提交、`reviewing` 方案审核中、`revision` 方案驳回待重提、`approved` 立项通过、`delivered` 已交卷、`evaluating` 评审中、`passed` 通过、`rejected` 未通过。
- **下一步**由状态推导：`revision` 给「重提方案」（表单改 `plan` 后调 `PUT /applications/{id}/plan?token=`，展示 `revision` 次数，上限 3）；`approved` / `delivered` 给「交卷」（进 `/submit`）；`evaluating` 显示等待评审；`passed` / `rejected` 显示结果。
- 验收清单：初始展示课题 `acceptance` 条目；结论已出后按 `checks` 显示每条通过 / 未通过与备注；未评的条目不默认通过，不伪造进度。
- 失败态：编号不存在与凭证错统一提示「没查到，编号或凭证不对」；`409` 提示当前状态不能操作。

## 交卷 `/submit`

压入页。

- 由我的考试进入（`?application=<id>`），需带查询凭证或已登录（P4）；未立项 / 无资格时提示并禁用。
- 表单：交付物多行（名称、类型、链接 URL，可增删；展示课题必交类型）、`summary` 过程说明 / 复盘（必填）。
- 提交 `POST /applications/{id}/submissions?token=`；校验必交类型缺失给中文提示（`400`）；状态不允许（`409`）如实提示。
- 成功后显示「已交卷 · 第 N 轮」，返回我的考试刷新；提交失败不伪造成功。

## 帮助页

- `/process`、`/scoring`、`/teaching`、`/materials` 保留为规则说明（`data/assessment/*` 静态载荷），只讲机制与材料要求，不承载题面正本。
- 题面、验收标准与交付物要求以 Provider 课题为准。

## 履历与设置

- `/resume` 履历、`/settings` 设置保留现行结构（见 [talent.md](talent.md)）；履历后续可由 submissions / records 驱动，本版不接未实现接口、不放假数据。

## 接口对应

| 动作 | 方法路径 | 鉴权 | 说明 |
|:--|:--|:--|:--|
| 读课题列表 | `GET /topics` | 匿名 | 只出 `status=open`；可带 `mode` / `direction` |
| 读课题详情 | `GET /topics/{id}` | 匿名 | 非 open / 未知 404 |
| 报考 | `POST /applications` | 公开 | `{topic, name, email, ..., plan}`；响应 `{application, queryToken}`；幂等 |
| 查我的考试 | `GET /applications/{id}?token=` | 本人凭证 | 凭证错 / 编号不存在同 404 |
| 重提方案 | `PUT /applications/{id}/plan?token=` | 本人凭证 | 仅 `revision`；revision ≤ 3 |
| 读交卷记录 | `GET /applications/{id}/submissions?token=` | 本人凭证 | 按 round 升序 |
| 交卷 | `POST /applications/{id}/submissions?token=` | 本人凭证 | 仅 `approved` / `delivered`；必交类型校验 |
| 读评审结果 | `GET /applications/{id}/evaluation?token=` | 本人凭证 | 仅结论已出后返回逐条判定与结论 |

写入的 `Authorization` / `Content-Type` 与 `?token=` 走网关 `https://api.quanttide.com/qtrecurit`；基址可用 `VITE_QTRECURIT_API_BASE` 覆盖。
