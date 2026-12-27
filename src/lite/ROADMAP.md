# ROADMAP — qtrecurit Lite

当前版本 `0.2.0-alpha.3`（人才端原型：应聘 / 履历 / 设置、申请表、我的）。本版把「应聘」改为课题考试考生端：课题列表与详情、报考、交卷、我的考试。

> 正式版范围见本文件；预发布见 [TODO.md](TODO.md)；页面参考见 [docs/api-references/lite/exam.md](../../docs/api-references/lite/exam.md)。

## 本版：`0.3.0` 正式版（课题考试考生端）

- [ ] 底部页签改为「课题 / 履历 / 设置」；`/` 改为课题列表（匿名读 `GET /topics`，按方向 / 模式分组，含招考窗口 / 名额 / 状态；加载 / 失败重试不白屏）
- [ ] 新增 `/topics/:id` 课题详情：四段正文（背景 / 要求 / 支持与分成 / 验收）+ 验收 checklist（gate 标注）+ 交付物要求 + 窗口；「报考」入口（closed 禁用）
- [ ] `/apply` 改为报考：从课题进入预填 `topic`；基本字段 + `plan`（approach / support / split / team / 按模式）；`POST /applications` 提交落库，回显编号与查询凭证；幂等提示
- [ ] `/mine` 改为我的考试：状态 stepper、审核回复、下一步、验收清单状态、交卷轮次、评审结论；`revision` 时可重提方案（`PUT /applications/{id}/plan?token=`）
- [ ] 新增 `/submit` 交卷：交付物（名称 / 类型 / 链接，必交类型校验）+ 过程说明；`POST /applications/{id}/submissions?token=`；仅 `approved` / `delivered` 显示入口
- [ ] 帮助页（process / scoring / teaching / materials）保留为规则说明；题面不进 `data/assessment`，改读 `GET /topics`
- [ ] 履历 / 设置保留现行结构；履历后续可由 submissions / records 驱动（本版不造假，不接未实现接口）
- [ ] 接入 0.3.0 线 API：topics、applications、submissions、evaluation；错误映射中文；失败态不伪造成功
- [ ] 登录（P4 / rc 段）：接 qtcloud-auth 后「我的考试」按账号读取；查询凭证保留兼容
- [ ] 路由与深链全通、未知路径重定向课题页；`npm run lint && npm test && npm run build` 绿

## 待定

- `0.2.0` 线人才端原型（当前 alpha.3）是否先单独收口正式版，还是直接由 0.3.0 取代（本计划按 0.3.0 收口）
- 课题列表是否保留「匹配岗位 / 投递资格」形态（当前退出落地页；后续挂结果页或履历）
- 交卷附件是否只收 URL（与 provider 同口径）

## 不做的事

- 不复制题面正本进前端静态载荷（帮助页只放规则）
- 不显示未出结论的评审备注；不伪造进度 / 成功态
- 不做注册体系；不接支付 / 多租户

## 验收判据

- 匿名打开 `/` 能读课题列表与详情（断接口时进错误态可重试，不白屏）
- 报考成功回显编号 + 凭证；凭编号 + 凭证在我的考试看到状态；revision 可重提；approved 可交卷；交卷后状态 delivered
- 结果出后逐条验收与结论可见；失败 / 校验错误有中文提示
- `npm run lint && npm test && npm run build` 全绿；390px 与桌面真浏览器复核
