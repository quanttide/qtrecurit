# CLI 命令与 API 参考（0.2.0 线目标）

qtrecurit CLI 是数据采集管道 + 课题契约维护工具，不是考试流程的执行者：铁律「流程入手册，资产入代码」不变——题目契约是数据资产，可以进代码；答题 / 评审流程留在 Provider 与 Studio。

> 本文件记录现行命令与 0.2.0 线（课题考试系统）目标命令；实现进度见 provider plan（`qtcloud-devops plan status --repo qtrecurit --scope cli`，正式版 `qtcloud-devops plan show -v v0.2.0 --repo qtrecurit --scope cli`）。

## 现行命令（`cli/v0.1.1`）

| 命令 | 作用 | 备注 |
|:--|:--|:--|
| `qtrecurit report` | 招聘统计报告（岗位分布 / 投递趋势 / 漏斗） | 读 Lark 邮箱，Markdown 输出 |
| `qtrecurit refer` | 凭证化人才推荐（推荐信） | `--dry-run` 可预检 |
| `qtrecurit inbox sync` | 收件箱同步 | 最近一批 / 游标缓存 |

## 0.2.0 目标：`topic` 五命令（课题契约维护）

| 命令 | 参数 | Provider 调用 | 鉴权 |
|:--|:--|:--|:--|
| `qtrecurit topic list` | `[--status=open|draft|closed|all] [--mode=] [--direction=]` | `GET /topics` | 匿名只出 open；`draft` / `closed` / `all` 需管理员令牌 |
| `qtrecurit topic get <id>` | 课题 id | `GET /topics/{id}` | 匿名可读 open；非 open 需令牌 |
| `qtrecurit topic create <file.json>` | 课题 JSON（`id` 必填） | `POST /topics` | 管理员令牌 |
| `qtrecurit topic update <id> <file.json>` | 整条替换 | `PUT /topics/{id}` | 管理员令牌 |
| `qtrecurit topic delete <id>` | 课题 id | `DELETE /topics/{id}` | 管理员令牌 |

示例：

```bash
qtrecurit topic list --status=open
qtrecurit topic get data-retail-dashboard
qtrecurit topic create data-retail-dashboard.json
qtrecurit topic update data-retail-dashboard data-retail-dashboard.json
qtrecurit topic delete data-retail-dashboard
```

课题 JSON 字段与 Provider `Topic` 契约同形（见 [provider.md](provider.md) 课题节）：`id` / `title` / `description` / `mode` / `direction` / `content` / `acceptance` / `deliverables` / `steps` / `window` / `quota` / `status`。`update` 是整条替换，不是打补丁；文件里的 `id` 与目标不一致直接报错。写操作成功后回读核对。

## 配置

| 环境变量 | 默认值 | 说明 |
|:--|:--|:--|
| `QTRECURIT_PROVIDER_URL` | `https://api.quanttide.com/qtrecurit` | Provider 基址（网关） |
| `QTRECURIT_AUTH_URL` | `https://api.quanttide.com/qtcloud-auth` | 身份云基址（口令 / 共享登录） |
| `QTRECURIT_TOKEN` | 空 | 身份云访问令牌；不设时用共享登录状态（`~/.config/quanttide/credentials.json`） |
| `QTRECURIT_PROFILE` | `../../data/profile` | 岗位分类规则目录（report 用） |
| `XDG_CACHE_HOME` | `~/.cache` | 缓存目录 |
| `DEEPSEEK_API_KEY` | 空 | 邮件 LLM 分类（report 可选） |

## 错误口径

- Provider 错误体统一为 `{"error":{"code","message"}}`：`400 VALIDATION_ERROR`（字段缺失 / 非法）、`404 NOT_FOUND`、`409 CONFLICT`（重复 id / 状态冲突）、`401`（无令牌或失效）、`403`（非管理员）、`502`（身份云不可用）。CLI 按 code 映射可读提示，不吞错误。

## 不做的事

- 不做答卷提交 / 评审命令（流程不进代码；在 Provider API 与 Studio）。
- 不新做账号体系（复用身份云）；不在 CLI 内维护第二份课题正本。
