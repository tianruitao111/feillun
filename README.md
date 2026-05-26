# 飞轮笔记 · Feilun（对外商业版 · 协作仓库）

小红书 AI 内容创作 SaaS 的 **前端协作仓库**。  
本仓库 **不含** 内部核心 backend、生图 prompt、Worker 发布链。

> ⚠️ 开始开发前请先完整阅读 **[COLLABORATOR_RULES.md](./COLLABORATOR_RULES.md)**。

---

## 快速开始

### 1. 依赖

- Node.js 20+
- npm 9+

### 2. 启动 Mock + 前端

```bash
# 终端 1
cd mock-server
npm install
npm start
# → http://127.0.0.1:5000/api/saas/health

# 终端 2
cd frontend-saas
npm install
npm run dev
# → http://localhost:3100
```

### 3. Mock 测试账号

| 字段 | 值 |
|------|-----|
| 邮箱 | `demo@feilun.test` |
| 密码 | `demo123456` |

---

## 文档

| 文件 | 用途 |
|------|------|
| [COLLABORATOR_RULES.md](./COLLABORATOR_RULES.md) | **必读** 协作铁律、冻结文件清单 |
| [docs/API.md](./docs/API.md) | `/api/saas/*` 接口契约 |
| [feillun-manifest.json](./feillun-manifest.json) | 发布/同步白名单（甲方维护） |

---

## 生产环境

生产站点由甲方部署：**https://feilun.ltyfa.top**  
协作者 **无需** 也 **不应** 接触生产服务器与 backend 源码。

---

## License

MIT — 见仓库 LICENSE（如有）。
