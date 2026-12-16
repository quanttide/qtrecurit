# 量潮招聘 Lite

求职者端：微信式外壳——顶部 AppBar「量潮招聘」，底部三页签（岗位 / 考核 / 我的），整个设计以考核为中心。考核页签是候选人的考核工作台：凭查询凭证接入，围绕目标岗位展示考核路径、证据覆盖与缺口、我的记录与下一步；规则说明退为四个帮助页。岗位页签从 Provider 读取在招岗位。

与 `src/site` 同为 React + Vite + TypeScript，样式只用站内已有的 CSS 变量，一眼认出是同一个站。分工对齐 qtclass 的 site/lite：site 是公开讲招聘的门户，给候选人一个通向这里的入口；Lite 是候选人自己这一侧的完整站——考核全流程站内点得进去，不跳外部；Studio 是考核者视角，与 Lite 是同一套数据的两个视角（字段同构、权限不同）。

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
data/assessment/          # 考核内容库（一文件一个小节，文字源自 site 考核页与报名页）
public/logo200.png        # 站标，与 site 同一份（cmp 字节一致）
src/
├── models/assessment.ts  # 考核说明契约（Section / Block / Item / Tier）与按名取小节
├── models/provider.ts    # Provider 基址、请求与错误码契约
├── models/candidate.ts   # 候选人档案、查询凭证存取与 /me 读取
├── models/evidence.ts    # 证据匹配与进度统计（Lite 侧计算）
├── models/position.ts    # 岗位契约与 /positions、/positions/{id} 读取
├── models/display.ts     # 展示层数据：流程产出、课堂关键、甲乙方示意、示意案例、档案状态卡
├── pages/                # 页签三页：Home（考核系统：接入、目标岗位、考核路径、证据清单、记录、下一步）/ Positions（Provider 岗位列表）/ Mine（状态卡）
│                         # 压入四页：Process（流程节点）/ Scoring（维度卡 + 01–04 结构）/ Teaching（参与路径）/ Materials（要求 + 示意），隐藏页签
├── components/           # AppBar / TabBar / SectionView（按块渲染小节）；流程/评分/路径/示意在页面内组织
└── routes.ts             # 路由路径与页签的唯一来源
tests/                    # 集成测试：按候选人动线驱动整个 App（见 tests/README.md）
├── support/user.tsx       # 基础层：挂载 App，只暴露用户看得见、点得到的动作
├── setup.ts               # 默认拦截网络：/positions、/positions/{id}、/me 返回示例数据
├── user-journey.test.tsx # 用例层：接入考核台、证据缺口下一步、帮助页与我的
├── assessment.test.tsx   # 用例层：保存凭证、无效/过期、未定岗、岗位不可用、缺闸门、待明确
├── positions.test.tsx    # 用例层：岗位页签读取 Provider 列表与失败态
└── deep-link.test.tsx    # 用例层：深链直达、转发链接、打错地址
```

## 数据面

考核系统已接 Provider：查询凭证保存在本地，`GET /me` 取候选人档案，`GET /positions/{id}` 取目标岗位的考核路径与证据要求；证据匹配由 `models/evidence.ts` 在 Lite 侧计算。写入动作已接入：`PUT /me/position` 更换目标岗位、`POST /me/records` 对缺失证据提交记录。

岗位页签已接 Provider：`GET /positions`（生产基址 `https://api.quanttide.com/qtrecurit`，可用 `VITE_QTRECURIT_API_BASE_URL` 覆盖）；岗位广告面正本是 Site 的 `src/site/src/data/positions.ts`，经 `scripts/sync-provider-data.mjs` 同步到 Provider 种子并上传 OSS，Lite 不另存一份岗位正文。

考核说明契约静态先行：帮助页只认 `models/assessment.ts` 的 `Section` 形状，数据源当前为仓内静态载荷；Provider 接通后再换数据源（`GET /assessments`）。

文字只换载体、不改写：正本是 `src/site/src/pages/Assessment.tsx` 与 `Application.tsx`，`src/models/assessment.test.ts` 逐句比对，site 改了这里必须同步。联盟档案 `data/profile/qtrecurit/assessment.md` 是旧口径（缺三级漏斗、评分规则、教学实习三节），不作正本。

呈现改组不改规则：六页从告知改展示（漏斗图、流程节点、01–04 评分结构、参与路径、示意案例），展示层数据在 `src/models/display.ts`——步骤与环节名称锚定正本（`display.test` 兜底），示意案例为本层新增文案，不进 `data/assessment`（那里保持逐句镜像）。

## 待接

- 考核说明：Provider 的 `GET /assessments`（契约已同源，数据源待切换）
- 我的：与考核台共用查询凭证，查看评估记录与信任记录（当前仍为状态卡）

- 发版：版本号与 `lite/*` tag 归用户，上线走 `quanttide-site-release`
