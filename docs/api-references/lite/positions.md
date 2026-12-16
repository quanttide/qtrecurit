# 岗位页

路由 `/positions`，页签根页，从底部页签「岗位」进入。本页只做岗位浏览；岗位是考核系统的证据记账单位，考核路径与证据要求不在本页展开，由 [考核系统](assessment.md) 按候选人的目标岗位读取。

## 数据来源

- 调 Provider 的 `GET /positions`（无需认证）。
- 广告面字段（`name` / `employer` / `employment` / `category` / `duty` / `salary`）的正本是 Site 的 `src/site/src/data/positions.ts`，经 `scripts/sync-provider-data.mjs` 同步到 Provider 种子并落到 OSS。
- Lite 不存岗位正文，也不在构建产物里复制岗位数据。

## 页面

```text
+--------------------------------------
|  量潮招聘
+--------------------------------------
|  在招岗位
|  [量潮科技]
|    [岗位名 · 类别]
|    （职责）
|    [用工类型] [类别]
|  [量潮实训基地]
|    [岗位名 · 类别]
|    （职责）
|    [用工类型] [类别]
+--------------------------------------
|  *岗位          考核          我的
+--------------------------------------
```

雇主分组顺序固定为量潮科技（`qttech`）在前、量潮实训基地（`qtacademy`）在后；出现未知雇主 id 时归入「其他雇主」。

每张岗位卡片展示：

- 岗位名（`name`）
- 类别（`category`）
- 职责（`duty`）
- 薪酬待遇（`salary`，有则展示）
- 用工类型标签（`employment`）

## 状态

| 状态 | 页面表现 |
|:--|:--|
| 加载中 | 显示「正在加载岗位…」 |
| 成功 | 按雇主分组展示岗位卡片；无岗位时显示「暂无在招岗位。」 |
| Provider 请求失败 | 显示「岗位暂时加载不出来，请稍后再试。」，不白屏 |

## 契约字段

| 字段 | 类型 | 来源 | 用途 |
|:--|:--|:--|:--|
| `id` | string | Provider 种子键 | 岗位语义键，候选人 `position` 引用它 |
| `name` | string | Site 正本 | 岗位名 |
| `employer` | string | Site 正本 | 雇主 id，分组用 |
| `employment` | string | Site 正本 | 用工类型 |
| `category` | string | Site 正本 | 岗位类别 |
| `duty` | string | Site 正本 | 岗位职责 |
| `salary` | string | Site 正本 | 薪酬待遇，可空 |
| `assessment` | object | Provider 种子 | 考核路径映射，本页不展示，供考核系统读取 |
| `evidence` | array | Provider 种子 | 证据要求清单，本页不展示，供考核系统读取 |

实现：`src/lite/src/pages/Positions.tsx`、`src/lite/src/models/position.ts`。
