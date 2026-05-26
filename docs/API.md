# 飞轮 SaaS API 契约（协作版）

**Base URL**：`/api/saas`  
**鉴权**：除公开接口外，Header 带 `Authorization: Bearer <token>`  
**响应格式**：JSON `{ success: boolean, ... }`；错误 `{ success: false, message: string, code?: string }`

> 本文档仅描述 **协作者需要调用的接口形状**。实现细节在甲方内部 backend，不在本仓库。

---

## 健康检查

```
GET /health
→ { success: true, service: "saas", version: "v6.0", timestamp: "..." }
```

---

## 鉴权 `/auth`

| 方法 | 路径 | 鉴权 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/auth/register` | 否 | `{ email?, phone?, password, nickname? }` | `{ success, token, user }` |
| POST | `/auth/login` | 否 | `{ identifier, password }` | `{ success, token, user }` |
| GET | `/auth/me` | 是 | — | `{ success, user }` |
| PUT | `/auth/profile` | 是 | `{ nickname?, avatarUrl?, settings? }` | `{ success, user }` |

`user` 字段见 `frontend-saas/src/lib/types.ts` 中的 `SaasUser`（**只读引用，勿改 types 文件**）。

---

## 资产 `/assets`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/assets/products` | 产品列表 |
| POST | `/assets/products` | 创建产品 |
| GET | `/assets/personas` | 画像列表 |
| POST | `/assets/personas` | 创建画像 |
| GET | `/assets/style-preference` | 风格偏好 |
| PUT | `/assets/style-preference` | 更新偏好 |

---

## 生成 `/generate`

| 方法 | 路径 | 积分 | 请求体要点 |
|------|------|------|------------|
| POST | `/generate/express` | 1 | `{ topic, pageCount?, productAssetId?, personaAssetId? }` |
| POST | `/generate/express/stream` | 1 | 同上，SSE 流 |
| POST | `/generate/guided` | 2 | `{ topic, formulaId?, subThemeId?, ... }` |
| POST | `/generate/scheduled` | 2 | `{ calendarDate, itemIndex }` |
| POST | `/generate/by-ref` | 3 | `multipart` 封面图 + 字段 |
| GET | `/generate/notes` | — | 笔记列表 `?status=` |
| GET | `/generate/notes/:id` | — | 笔记详情 |
| PUT | `/generate/notes/:id/adopt` | — | 标记采纳 |

成功响应：`{ success: true, note: SaasNote, creditsRemaining?: number }`  
`SaasNote` 见 types.ts。

---

## 日历 `/calendar`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/calendar/plans` | 按日期范围查询 |
| POST | `/calendar/auto-fill` | 智能排期 |

---

## 发布 `/publish`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/publish/accounts` | 绑定账号列表 |
| POST | `/publish/tasks` | 创建发布任务 |
| GET | `/publish/tasks` | 任务列表 |

---

## 订阅 `/payments`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/payments/subscriptions` | 套餐信息 |
| GET | `/payments/usage` | 用量 |
| POST | `/payments/orders/create` | 创建订单 |

---

## 库 `/`（library 路由）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/formulas/by-industry?industryId=` | 行业公式 |
| GET | `/cover-styles` | 封面风格 |
| GET | `/sub-themes` | 子主题 |

---

## 变更流程

协作者 **不得** 自行修改 `types.ts` 或本文档。  
需要新字段时：

1. 在 GitHub Issue 说明场景与字段名  
2. 甲方更新 types + backend + 本文档  
3. 协作者再改 UI 调用

---

## Mock 对齐

本地 `mock-server/` 实现了上表 **最小子集**，供 UI 开发。  
与本文档不一致时，以甲方更新后的 `docs/API.md` 为准。
