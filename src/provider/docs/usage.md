# qtrecurit Provider — 使用文档

## 启动服务

```bash
cd src/provider
go run ./cmd/server
```

服务默认监听 `http://127.0.0.1:8000`，可通过 `QTRECURIT_ADDR` 修改。

生产入口走系统级 API 网关：`https://api.quanttide.com/qtrecurit`。下文示例用本地地址，线上把基址换成网关地址即可。

## API 端点

### 健康检查

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/healthz` | 健康检查 |

### 考评标准（只读，透明公开）

| 方法 | 路径 | 说明 |
|:-----|:-----|:-----|
| GET | `/policies` | 政策列表 |
| GET | `/policies/{id}` | 政策详情 |
| GET | `/criteria` | 筛选标准列表 |
| GET | `/criteria/{id}` | 筛选标准详情 |
| GET | `/assessments` | 考核说明小节列表（`Section` 契约与 Lite 一致） |
| GET | `/assessments/{id}` | 考核说明小节详情（`id` 即 `section.name`） |

### 候选人档案（内部写入 + 候选人自查询）

| 方法 | 路径 | 说明 |
|:-----|:-----|:-----|
| GET | `/candidates` | 候选人列表（内部，身份云管理员） |
| POST | `/candidates` | 创建候选人（内部写入，自动签发查询凭证，身份云管理员） |
| GET | `/candidates/{id}` | 候选人凭查询凭证查看自己的档案 |
| GET | `/me` | 候选人只凭查询凭证查看自己的档案（推荐 Lite 使用） |
| PUT | `/candidates/{id}` | 更新候选人（内部，身份云管理员） |
| DELETE | `/candidates/{id}` | 删除候选人（内部，身份云管理员） |
| POST | `/candidates/{id}/query-token` | 重新签发查询凭证（内部，身份云管理员） |
| DELETE | `/candidates/{id}/query-token` | 撤销当前查询凭证（内部，身份云管理员） |

内部写入端点：携带 `Authorization: Bearer <access_token>`，经 qtcloud-auth `/userinfo` 核对 `role=admin`；缺失/无效返回 `401`，非管理员返回 `403`，身份云不可用返回 `502`。

## 示例

### 考评标准只读

```bash
curl http://localhost:8000/assessments
```

返回小节数组，每个小节形状与 Lite 的 `Section` 一致：

```json
{
  "name": "tiers",
  "title": "三级漏斗",
  "blocks": [
    { "kind": "p", "text": "上一级不过，淘汰到下一级。" },
    { "kind": "tiers", "tiers": [{ "name": "标准模式", "owner": "量潮科技", "description": "…" }] }
  ]
}
```

### 内部写入：创建候选人（评估 + 信任记录同构）

```bash
curl -X POST http://localhost:8000/candidates \
  -H 'Authorization: Bearer <qtcloud-auth access_token>' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "张三",
    "level": "实训生",
    "track": "T0-A",
    "records": [
      {"type": "问卷分析", "title": "责任心问卷", "description": "结构化问卷分析结果", "date": "2026-08-01", "source": "CLI 采集", "status": "done"},
      {"type": "历史行为", "title": "实训项目交付", "description": "按时交付任务", "date": "2026-08-05", "source": "考核沉淀", "status": "done"}
    ]
  }'
```

返回：

```json
{
  "id": "3f2a...",
  "name": "张三",
  "query_token": "9c1b...",
  "level": "实训生",
  "track": "T0-A",
  "records": [...],
  "created_at": "2026-08-09T00:00:00Z",
  "updated_at": "2026-08-09T00:00:00Z"
}
```

### 候选人自查询

候选人访问自己的档案时在请求头携带查询凭证；推荐使用不带 id 的 `/me`：

```bash
curl http://localhost:8000/me \
  -H 'Authorization: Bearer 9c1b...'
```

也可按 id 查询 `GET /candidates/{id}`。响应不会回显 `query_token`；凭证缺失、无效、过期或已撤销时返回 `401`。

### 查询凭证生命周期

- 创建候选人时自动签发，默认 90 天过期（`QTRECURIT_QUERY_TOKEN_TTL` 可配）。
- `POST /candidates/{id}/query-token` 重新签发：旧凭证立即失效，新凭证只返回一次。
- `DELETE /candidates/{id}/query-token` 撤销当前凭证；重复撤销幂等。
- 删除候选人后，原凭证随档案一起失效。
- 普通 `PUT /candidates/{id}` 更新不覆盖查询凭证生命周期。

## 运行测试

```bash
cd src/provider
go test ./...
```

## 项目结构

```
src/provider/
├── cmd/server/       # 服务入口
├── internal/
│   ├── api/          # HTTP handler（Policy / Criterion / Assessment / Candidates / Health）
│   ├── config/       # 配置管理（文件 + 环境变量）
│   ├── model/        # 档案 schema 契约（候选人与考评标准）
│   ├── store/        # 存储层（FileStore，S3 预留）
│   └── version/      # 版本号
├── testdata/         # 测试配置
├── docs/usage.md     # 本文档
├── go.mod
└── README.md
```
