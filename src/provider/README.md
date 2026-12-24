# qtrecurit Provider

qtrecurit Provider 是招聘系统的数据服务端（Go）：接收 Lite 申请表单提交，内部（Studio / CLI）读写候选人档案与考评数据；岗位数据保留在 Provider。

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
| `QTRECURIT_STORE_PATH` | `data` | 存储路径：file 驱动为目录，oss 驱动为桶名 |
| `QTRECURIT_STORE_KEY` | 空 | oss 对象键前缀（集合按 `{key}/{collection}.json` 存对象） |
| `QTCLOUD_OSS_ENDPOINT` | `oss-cn-hangzhou.aliyuncs.com` | 对象存储接入点（oss 驱动） |
| `QTCLOUD_OSS_ACCESS_KEY_ID` | 空 | 对象存储 AccessKey ID（oss 驱动必填） |
| `QTCLOUD_OSS_ACCESS_KEY_SECRET` | 空 | 对象存储 AccessKey Secret（oss 驱动必填） |
| `QTRECURIT_LOG_LEVEL` | `info` | 日志级别 |
| `QTRECURIT_LOG_FORMAT` | `text` | 日志格式，`text` 或 `json` |
| `QTRECURIT_CORS_ORIGINS` | 空 | 允许跨域访问的浏览器来源，逗号分隔（如 `https://lite.recurit.quanttide.com`） |
| `QTRECURIT_API_BASE_URL` | `https://api.quanttide.com` | API 网关基址；内部端点经 `<base>/qtcloud-auth` 核对身份 |

## API

生产入口走系统级 API 网关：`https://api.quanttide.com/qtrecurit`（网关只做转发，回源 FC 直连地址见 `manifests/terraform/outputs.tf`）。

| 域 | 端点 | 鉴权 | 说明 |
|:---|:-----|:-----|:-----|
| Health | `GET /healthz` | 否 | 健康检查（含 `version`，与镜像 tag 同源） |
| Policies | `GET /policies` | 否 | 政策列表（只读） |
| Policies | `GET /policies/{id}` | 否 | 政策详情 |
| Criteria | `GET /criteria` | 否 | 筛选标准列表（只读） |
| Criteria | `GET /criteria/{id}` | 否 | 筛选标准详情 |
| Positions | `GET /positions` | 否 | 岗位列表（后台数据保留，只读） |
| Positions | `GET /positions/{id}` | 否 | 岗位详情（`id` 即岗位语义键） |
| Applications | `POST /applications` | 否 | Lite 申请表单提交（公开写，服务端生成 id/status/时间戳） |
| Applications | `GET /applications` | 身份云管理员 | 申请列表（支持 `?mode=` / `?status=` 过滤） |
| Applications | `GET /applications/{id}` | 身份云管理员 | 申请详情 |
| Applications | `PUT /applications/{id}` | 身份云管理员 | 更新审核状态与审核备注（不改申请正文） |
| Applications | `DELETE /applications/{id}` | 身份云管理员 | 删除申请 |
| Candidates | `GET /candidates` | 身份云管理员 | 候选人列表（支持 `?position=` 过滤） |
| Candidates | `POST /candidates` | 身份云管理员 | 创建候选人档案（内部） |
| Candidates | `GET /candidates/{id}` | 身份云管理员 | 候选人详情（内部） |
| Candidates | `PUT /candidates/{id}` | 身份云管理员 | 整条替换候选人档案（内部） |
| Candidates | `DELETE /candidates/{id}` | 身份云管理员 | 删除候选人档案（内部） |

申请契约、各模式 `work_plan` 字段、校验规则与旧接口清理清单见 `docs/api-references/provider.md`。旧接口已删除：`GET /assessments`、`GET /assessments/{id}`、`GET /me`、`PUT /me/position`、`POST /me/records`、候选人查询凭证签发/撤销接口；候选人契约不再包含 `query_token*` 字段。

## 架构说明

Provider 只做两件事：

1. **持久化** — 接收 Lite 申请表单与内部写入数据，存入本地 JSON 文件或对象存储（驱动由 quanttide-core 的 `storage` 提供，`file` / `oss` 两种，OSS 按 `QTCLOUD_OSS_*` 接入）
2. **权限控制** — 申请提交公开；内部读写端点经 qtcloud-auth `/userinfo` 核对身份，要求 `role=admin`，不另立独立 Token

CLI 负责采集（邮件拉取、漏斗分析、知识提炼链）并加工整理，然后通过 API 写入 Provider。Provider 不重复造数据。

浏览器端（Lite 等）跨域提交申请时，把站点来源配到 `QTRECURIT_CORS_ORIGINS`，Provider 会处理 `OPTIONS` 预检并下发 `Authorization / Content-Type` 允许头。
