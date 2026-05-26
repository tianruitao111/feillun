# 飞轮（Feillun）协作开发铁律

**版本**：v1.0 · 2026-05-26  
**适用对象**：受雇/外包协助开发对外商业版的前端工程师  
**仓库**：https://github.com/tianruitao111/feillun  

---

## 一句话

你只负责 **UI / 交互 / 页面流程**；**接口契约、鉴权、类型、生成链路** 由甲方维护。  
违反「冻结文件」规则会导致后期无法合并回内部项目。

---

## 1. 仓库边界

### ✅ 你可以做

| 区域 | 说明 |
|------|------|
| `frontend-saas/src/pages/**` | 新增/修改页面、表单、布局、文案 |
| `frontend-saas/src/components/**` | 新增组件；可改现有组件的 UI（勿动 API 调用签名） |
| `frontend-saas/src/index.css` | 全局样式、Tailwind 扩展 |
| `frontend-saas/public/**` | 静态资源 |

### ⚠️ 半冻结（仅允许「追加」，禁止重写）

| 文件 | 允许 | 禁止 |
|------|------|------|
| `src/App.tsx` | 新增 `<Route>` | 删除/改已有路由路径 |
| `src/components/Layout.tsx` | 新增导航项 | 改鉴权/登出/布局骨架逻辑 |

### 🔒 冻结（禁止修改，除非甲方书面确认）

```
frontend-saas/src/lib/api.ts
frontend-saas/src/lib/types.ts
frontend-saas/src/lib/constants.ts
frontend-saas/src/lib/tierCapabilities.ts
frontend-saas/src/lib/generationStream.ts
frontend-saas/src/lib/runGeneration.ts
frontend-saas/src/lib/extractApiError.ts
frontend-saas/src/lib/copyPublishPack.ts
frontend-saas/src/lib/liveStageLabel.ts
frontend-saas/src/store/user.ts
frontend-saas/src/store/workContext.ts
frontend-saas/vite.config.ts
frontend-saas/package.json
frontend-saas/tsconfig.json
frontend-saas/tailwind.config.ts
frontend-saas/postcss.config.js
frontend-saas/src/main.tsx
```

**需要新接口字段？** → 在 Issue / PR 描述里写需求，由甲方改 `types.ts` + `api.ts`，你再对接。

### ❌ 绝对禁止

- 添加 `backend/`、`worker/`、`electron` 等目录
- 调用非 `/api/saas/*` 的 API 路径
- 提交 `.env`、Token、密码、服务器 IP
- 逆向猜测或复制「内部版」代码（你无权访问内部仓库）
- 在 frontend 写死 prompt、生图参数、发布脚本逻辑

---

## 2. 开发方式

### 本地启动（Mock，无需真实后端）

```bash
# 终端 1：Mock API（端口 5000）
cd mock-server && npm install && npm start

# 终端 2：前端（端口 3100，代理到 Mock）
cd frontend-saas && npm install && npm run dev
```

浏览器打开 http://localhost:3100  
Mock 测试账号：`demo@feilun.test` / `demo123456`

### 接口契约

所有接口以 **`docs/API.md`** 为准。  
Mock 返回结构与文档一致；联调阶段甲方提供测试环境 URL + 账号。

---

## 3. PR 规范（方便甲方拉回内部）

1. **小步提交**：一个 PR 只做一类改动（如「订阅页 UI」）  
2. **PR 标题**：`feat(ui): 订阅页套餐卡片` / `fix(ui): 日历空状态`  
3. **说明必填**：改了哪些页面、是否新增路由、是否依赖新 API  
4. **不要改** `feillun-manifest.json`、`COLLABORATOR_RULES.md`（甲方维护）  
5. 截图或录屏附在 PR 中

---

## 4. 目录结构（勿随意调整）

```
feillun/
├── frontend-saas/          ← 唯一前端工程
├── mock-server/            ← 本地 Mock（开发用，不部署）
├── docs/API.md             ← 接口契约（只读）
├── COLLABORATOR_RULES.md   ← 本文件
└── README.md
```

`frontend-saas/` 内路径必须与上表一致，**禁止**改成 `src/`、`web/`、`app/` 等其他结构。

---

## 5. 甲方合并流程（你需知晓）

你合并到 `feillun` 的 `main` 后，甲方会：

1. 运行 `sync-from-feillun.sh` 仅拉回 `pages/`、`components/`、样式  
2. 在内部项目接上真实 backend / 生图 / 发布核心  
3. 部署到 https://feilun.ltyfa.top  

因此：**冻结文件 + 稳定目录 = 合并成本最低**。

---

## 6. 违规处理

- 修改冻结文件：PR 会被要求 revert  
- 提交敏感信息：立即撤销 commit，甲方轮换密钥  
- 引入 backend 代码：PR 拒绝合并  

---

**有疑问**：在 GitHub Issue 提问，标注 `@甲方` 和所需 API 字段，不要自行改契约文件。
