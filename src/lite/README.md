# 量潮招聘 Lite

求职者端：微信式外壳——顶部 AppBar「量潮招聘」，底部两页签（申请 / 我的）。申请页是纯表单工具：选择考核模式、填写基本信息与按模式动态切换的工作计划书，校验后生成报名邮件并支持复制与重置；规则说明在 site，Lite 不重复二次说明；考核规则说明退为四个帮助页。岗位与考核的 Provider 后台数据保留，Lite 页面不再提供岗位页签与考核台。

与 `src/site` 同为 React + Vite + TypeScript，样式只用站内已有的 CSS 变量，一眼认出是同一个站。分工对齐 qtclass 的 site/lite：site 是公开讲招聘的门户，给候选人一个通向这里的入口；Lite 是候选人自己这一侧的完整站——申请说明与材料要求站内点得进去，不跳外部；Studio 是考核者视角，与 Lite 是同一套数据的两个视角（字段同构、权限不同）。

## 开发

```bash
npm install
npm run dev      # 本地预览
npm run build    # tsc + vite 构建
npm run lint
npm test
```

## 结构

```
data/assessment/          # 考核说明内容库（一文件一小节，帮助页静态载荷）
public/logo200.png        # 站标，与 site 同一份（cmp 字节一致）
src/
├── models/assessment.ts  # 考核说明契约（Section / Block / Item / Tier）与按名取小节
├── models/display.ts     # 展示层数据：流程产出、课堂关键、示意案例、档案状态卡
├── pages/                # 页签两页：Applyment（申请：考核模式选择表单与报名邮件生成）/ Mine（状态卡）
│                         # 压入四页：Process（流程节点）/ Scoring（维度卡 + 01–04 结构）/ Teaching（参与路径）/ Materials（要求 + 示意），隐藏页签
├── components/           # AppBar / TabBar / SectionView（按块渲染小节）；流程/评分/路径/示意在页面内组织
└── routes.ts             # 路由路径与页签的唯一来源
tests/                    # 集成测试：按候选人动线驱动整个 App（见 tests/README.md）
├── support/user.tsx       # 基础层：挂载 App，只暴露用户看得见、点得到的动作
├── setup.ts               # 每个用例前后清空本地存储
├── user-journey.test.tsx # 用例层：模式选择、表单校验、生成/复制/重置邮件与我的
└── deep-link.test.tsx    # 用例层：深链直达、转发链接、打错地址
```

## 数据面

Lite 页面当前为静态内容，不读取 Provider 服务端数据。岗位与考核的 Provider 后台数据保留，Lite 不再提供岗位页签与考核台。

考核说明契约静态先行：帮助页只认 `models/assessment.ts` 的 `Section` 形状，数据源当前为仓内静态载荷；Provider 的 `GET /assessments` 仍保留，数据源待切换。

文字只换载体、不改写：考核说明正本是 `src/site/src/pages/Assessment.tsx` 与 `Application.tsx`，`src/models/assessment.test.ts` 逐句比对，site 改了这里必须同步。申请页口径取自《报名方式》（applyment.md）与量潮招聘公告。联盟档案 `data/profile/qtrecurit/assessment.md` 是旧口径（缺三级漏斗、评分规则、教学实习三节），不作正本。

呈现改组不改规则：六页从告知改展示（漏斗图、流程节点、01–04 评分结构、参与路径、示意案例），展示层数据在 `src/models/display.ts`——步骤与环节名称锚定正本（`display.test` 兜底），示意案例为本层新增文案，不进 `data/assessment`（那里保持逐句镜像）。

## 待接

- 我的：凭查询凭证查看评估记录与信任记录（当前仍为状态卡）

- 发版：版本号与 `lite/*` tag 归用户，上线走 `quanttide-site-release`
