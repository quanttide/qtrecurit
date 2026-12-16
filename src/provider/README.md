# qtrecurit Provider

qtrecurit Provider 是招聘系统的数据服务端（Go）：内部写入考评数据（评估记录 + 信任记录），候选人凭查询凭证自查询。产品上下文见 `data/roadmap/qtrecurit/product.md`。

## 启动

```bash
cd src/provider
go run ./cmd/server
```

配置通过环境变量设定（见下方说明），也支持 JSON 配置文件（`CONFIG_PATH` 环境变量指定）。

## 环境变量

| 变量 | 默认值 | 说明 |
|:-----|:-------|:-----|
| `QTRECURIT_ADDR` | `:8000` | 监听地址 |
| `QTRECURIT_STORE_DRIVER` | `file` | 存储驱动（`file` / `oss`，`s3` 为别名） |
| `QTRECURIT_STORE_PATH` | `data` | 数据存储目录 |
| `QTRECURIT_LOG_LEVEL` | `info` | 日志级别 |
| `QTRECURIT_LOG_FORMAT` | `text` | 日志格式，`text` 或 `json` |
| `QTRECURIT_CORS_ORIGINS` | 空 | 允许跨域读取的浏览器来源，逗号分隔（如 `https://lite.recurit.quanttide.com`） |
| `QTRECURIT_API_BASE_URL` | `https://api.quanttide.com` | API 网关基址；内部写入端点经 `<base>/qtcloud-auth` 核对身份 |
| `QTRECURIT_QUERY_TOKEN_TTL` | `2160h` | 候选人查询凭证有效期（Go duration，默认 90 天） |

## API

生产入口走系统级 API 网关：`https://api.quanttide.com/qtrecurit`（网关只做转发，回源 FC 直连地址见 `manifests/terraform/outputs.tf`）。

| 域 | 端点 | 鉴权 | 说明 |
|:---|:-----|:-----|:-----|
| 域 | 端点 | 鉴权 | 说明 |
|:---|:-----|:-----|:-----|
| Health | `GET /healthz` | 否 | 健康检查（含 `version`，与镜像 tag 同源） |
| Criteria | `GET /policies` | 否 | 政策列表（只读） |
| Criteria | `GET /policies/{id}` | 否 | 政策详情 |
| Criteria | `GET /criteria` | 否 | 筛选标准列表（只读） |
| Criteria | `GET /criteria/{id}` | 否 | 筛选标准详情 |
| Criteria | `GET /assessments` | 否 | 考核说明小节列表（与 Lite `Section` 契约同源，只读） |
| Criteria | `GET /assessments/{id}` | 否 | 考核说明小节详情（`id` 即 `section.name`） |
| Positions | `GET /positions` | 否 | 岗位列表（证据目标面，只读） |
| Positions | `GET /positions/{id}` | 否 | 岗位详情（`id` 即种子键） |
| Candidates | `GET/POST /candidates` | 身份云管理员 | 候选人列表（支持 `?position=` 过滤）/ 创建（内部写入，`Authorization: Bearer`） |
| Candidates | `GET /candidates/{id}` | 查询凭证 | 候选人凭查询凭证查看自己的档案 |
| Candidates | `GET /me` | 查询凭证 | 候选人只凭查询凭证查看自己的档案 |
| Candidates | `PUT /me/position` | 查询凭证 | 候选人设置/清空自己的目标岗位 |
| Candidates | `POST /me/records` | 查询凭证 | 候选人提交一条证据记录（source=候选人提交，status=submitted） |
| Candidates | `PUT/DELETE /candidates/{id}` | 身份云管理员 | 候选人更新 / 删除（内部，`Authorization: Bearer`） |
| Candidates | `POST /candidates/{id}/query-token` | 身份云管理员 | 重新签发查询凭证（旧凭证立即失效） |
| Candidates | `DELETE /candidates/{id}/query-token` | 身份云管理员 | 撤销当前查询凭证 |

考评标准是透明公开的基础——无需登录即可读。考核说明 `assessments` 的小节形状（`Section / Block / Item / Tier`）与 `src/lite/src/models/assessment.ts` 一致，页面可直接消费；种子由 `scripts/sync-provider-data.mjs` 从 Lite 载荷生成。

岗位 `positions` 是证据的记账单位：广告面字段（`name` / `employer` / `employment` / `category` / `duty` / `salary`）由 `scripts/sync-provider-data.mjs` 从 Site 的 `src/site/src/data/positions.ts` 正本生成进种子；岗位定义认什么证据（`evidence` 要求清单，按 `Record.type` 对候选人记录）与考核路径映射（`assessment.mode/direction/sections`）在种子维护、留空表示待明确项，匹配归消费端（Lite 呈现我有什么/缺什么，Studio 呈现证据齐不齐）；线上数据桶 `oss://qtrecurit-provider/qtrecurit/positions.json`，种子一致性由守卫测试把关。

候选人档案的评估字段与信任字段同构（统一 `records` 记录单元），筛选评估的产出即信任档案的记录；`position` 挂目标岗位，证据按岗位积累。

候选人查询：创建候选人时自动签发 `query_token`，候选人访问自己的档案与自服务写接口时在请求头携带 `Authorization: Bearer <query_token>`；凭证缺失、无效、过期或已撤销返回 `401`。推荐浏览器端使用 `GET /me`（不需要候选人 id）；`PUT /me/position` 设置/清空目标岗位，`POST /me/records` 提交证据记录。凭证有效期由 `QTRECURIT_QUERY_TOKEN_TTL` 控制，支持重新签发与撤销。

## 架构说明

Provider 只做两件事：

1. **持久化** — 接收 CLI 采集的数据，存入本地 JSON 文件或对象存储（`file` / `oss` 驱动，参照 qtadmin provider 模式）
2. **权限控制** — 候选人凭 `query_token`（`Authorization: Bearer`）访问自己的档案；内部写入端点经 qtcloud-auth `/userinfo` 核对 `role=admin`

内部写入端点（列表、创建、更新、删除）经 qtcloud-auth `/userinfo` 核对身份，要求 `role=admin`；不另立独立 Token。CLI 负责采集（邮件拉取、漏斗分析、知识提炼链）并加工整理，然后通过 API 写入 Provider。Provider 不重复造数据。

浏览器端（Lite 等）跨域读取时，把站点来源配到 `QTRECURIT_CORS_ORIGINS`，Provider 会处理 `OPTIONS` 预检并下发 `Authorization / Content-Type` 允许头。
