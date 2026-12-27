# ROADMAP — qtrecurit Studio

当前版本 `0.2.0`（`studio/v0.2.0`）：考核标准 + 候选人空态，静态载荷。本版改为评审工作台：评审队列、评审详情、报考管理、候选人档案。

> 正式版范围见本文件；预发布见 [TODO.md](TODO.md)；页面与调用 API 见 [docs/api-references/studio.md](../../docs/api-references/studio.md)。

## 本版：`0.3.0` 正式版（评审工作台）

- [ ] 接入 Provider（`QTRECURIT_API_BASE_URL` / 网关）与身份云登录（qtcloud-auth，管理员 `role=admin`）；不再用静态候选人假数据
- [ ] **评审队列（工作项投影）**：从 applications / submissions / evaluations 投影 WorkItem：待评审、缺交付物 blocked、逾期 / 即将到期；主操作进评审详情；不存投影状态
- [ ] **评审详情**：课题题面（`GET /topics/{id}`）、交付物（`GET submissions`）、过程说明；按 `acceptance` 逐条判定（`PUT acceptance`，追加 history）；维度档位 + gate + 结论（`PUT evaluation`）；闸门未过不能提交 passed；未交卷显示阻塞原因
- [ ] **报考管理**：`GET /applications?topic=&status=`；查看方案（topic / plan / revision）；审核动作 `PUT /applications/{id}`（reviewing / revision / approved / rejected）；revision 次数展示
- [ ] **候选人档案**：`GET/POST/PUT /candidates`；记录数与详情；内部追加 Record（如 `topic-evaluation`，不自动合并 application）
- [ ] **考核标准**：保留现行只读规则页（静态载荷）；题面以 Provider topics 为准，不在 Studio 抄题
- [ ] 工作项投影与风险：仿 qtconsult 交互模型；`blocked_by` / `overdue` / `dueSoon`；责任指派（评审人）在交互层
- [ ] `flutter analyze && flutter test && flutter build web` 绿

## 待定

- WorkItem 投影放 `lib/interaction/`（Dart 纯函数）还是只做页面级推导（建议前者，参照 qtconsult）
- 评审员角色：是否只用 `role=admin`，还是扩 `reviewer`
- 题面只读是否单独一页（还是只在评审详情内展示）

## 不做的事

- 不做题面编辑 / 上传（走 CLI 或 API）
- 不做多租户与权限矩阵；不做客户端伪造状态
- 不自动合并 application 与 candidate

## 验收判据

- 管理员登录后队列可从 Provider 拉到待评审；缺交付物显示阻塞；逾期按 deadline 标风险
- 评审详情逐条判定可写回并在 history 累加；闸门未过提交 passed 被拒；结论写回后队列消失 / 状态更新
- 候选人档案可读可加记录；题面 / 规则只读不写
- `flutter analyze && flutter test && flutter build web` 全绿；线上 Studio 200
