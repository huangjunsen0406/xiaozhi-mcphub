# xiaozhi-mcphub：为小智AI平台优化的 MCP 工具桥接与控制台

[English Version](README.md) | 中文版 | [Tiếng Việt](README.vi.md)

**xiaozhi-mcphub** 是面向小智 AI 平台优化的 MCP（Model Context Protocol）桥接与管理平台，提供多端点管理、自动重连、向量智能路由、OpenAPI 兼容访问等特性。

![控制面板预览](assets/dashboard.zh.png)

## 🚀 功能概览

- **小智平台集成（增强）**：
  - **多端点管理**：通过 WebSocket 与多个小智端点双向通信（支持启用/禁用、编辑、重连、状态查询）。
  - **智能重连**：支持快速重连模式、指数退避、无限重连与休眠窗口，可通过环境变量精细化控制。
  - **工具同步**：服务器工具变化可通知小智端点，保证工具列表与状态及时更新。
  - **分组与智能路由**：端点可绑定到指定分组，或启用 `$smart` 智能路由。

- **MCP 管理（继承并增强）**：
  - 标准 MCP 服务器统一管理（支持 stdio / SSE / HTTP 访问模式）。
  - 服务器/工具/提示词开关、描述与分组化管理。
  - 提供统一 MCP 入口、分组入口和按服务器的专用入口。

- **控制台与鉴权**：
  - 前端控制台（React + Vite + Tailwind）一站式管理 Servers、Groups、Users、Logs、Settings、Xiaozhi Endpoints、Market 等。
  - 基于 JWT 的认证与用户上下文中间件，内置管理员默认账户。

- **OpenAPI 与工具直连**：
  - 暴露 OpenAPI 文档与统计端点。
  - 通过 OpenAPI 兼容端点直接调用指定服务器的工具。

## 🧩 核心差异与增强

- 小智端点的**多端点管理与状态**能力，兼容老接口但以多端点为主。
- 端点级**重连策略**与全局**快速重连**开关。
- `$smart` 智能路由接入（可选），并与小智端点自动联动。
- 数据库使用 **PostgreSQL + pgvector**，默认会初始化示例服务器与管理员账户。

## 🔧 快速开始

### 方式一：使用 DockerHub 镜像（推荐）

```bash
# 获取镜像
docker pull huangjunsen/xiaozhi-mcphub:latest

# 运行（请按需修改数据库地址与口令）
# 1.1.x 使用 DB_URL；v1.0.3 的 DATABASE_URL 仍可作为兼容回退
docker run -d \
  --name xiaozhi-mcphub \
  -p 3000:3000 \
  -e DB_URL="postgres://xiaozhi:xiaozhi123456@host.docker.internal:5432/xiaozhi_mcphub" \
  -e SMART_ROUTING_ENABLED="false" \
  -v $(pwd)/data:/app/data \
  huangjunsen/xiaozhi-mcphub:latest

# 访问控制台
# http://localhost:3000
```

- 可选环境变量：
  - `ADMIN_PASSWORD`：`admin` 管理员的初始密码（仅首次空用户库初始化时生效，已有用户后会被忽略）。
  - `BASE_PATH`：二级路径部署（如 `/mcphub`）。
  - `JWT_SECRET`：JWT 密钥（生产环境建议手动设置）。
  - `SMART_ROUTING_ENABLED`：是否开启智能路由（默认 "false"）。
  - `OPENAI_API_KEY`、`OPENAI_API_BASE_URL`、`OPENAI_API_EMBEDDING_MODEL`：开启智能路由时所需。

> **默认管理员账号（`admin`）：**
> - **Docker Compose（`docker-compose.yml`）**：已内置 `ADMIN_PASSWORD: "${ADMIN_PASSWORD:-admin123}"`，开箱即可用 `admin` / `admin123`（或你自定义的 `ADMIN_PASSWORD`）登录，首次登录后系统会弹窗提醒修改密码。
> - **`docker run` / 未设置 `ADMIN_PASSWORD` 的生产首次启动**：空库启动时会**自动生成随机密码**并在启动日志中醒目打印（搜索 `Generated admin password`，可通过 `docker logs xiaozhi-mcphub` 查看）；也可以通过 `-e ADMIN_PASSWORD="你的强密码"` 预设。
> - **从旧版（如 v1.0.3）升级**：沿用原数据库中已有的管理员密码，不会重置覆盖。
> - **本地开发模式（`NODE_ENV=development` / `pnpm dev`）**：未设置 `ADMIN_PASSWORD` 时默认为 `admin` / `admin123`。
> - 首次登录后请及时修改管理员密码；普通注册用户无法创建或修改 `STDIO` 类型的 MCP 服务器，需使用管理员账号操作。

### 方式二：Docker Compose 一键启动

仓库已提供 `docker-compose.yml`，包含 `pgvector` 与应用服务：

```bash
docker compose up -d

# 查看日志（可选）
docker compose logs -f mcphub
```

关键变量（可在 compose 中修改）

- `DB_URL`: `postgres://xiaozhi:密码@db:5432/xiaozhi_mcphub`（旧名 `DATABASE_URL` 仍兼容）
- `ADMIN_PASSWORD`: `admin` 初始密码（`docker-compose.yml` 默认配置为 `admin123`，仅首次空库启动时生效，建议修改；删掉该行则自动生成随机密码并打印到日志）
- `SMART_ROUTING_ENABLED`: 开启/关闭智能路由（默认 "false"）
- 可选：`BASE_PATH`、`JWT_SECRET`、`OPENAI_API_KEY` 等（见上）

### 从 v1.0.3 升级

如果已经升到 1.1.x 且 servers 看起来丢了，**不要清 Postgres volume**。
只要库里还留着旧表 `mcp_servers`，新版本启动时会把缺失的行补偿拷进 `servers`。
推荐把环境变量改成：

```bash
# 旧（v1.0.3）
DATABASE_URL=postgres://xiaozhi:…@db:5432/xiaozhi_mcphub

# 新（1.1.x）— 同一套账号 / 同一 volume
DB_URL=postgres://xiaozhi:…@db:5432/xiaozhi_mcphub
```

详见 [documents/docs/configuration/upgrade-from-v103.md](documents/docs/configuration/upgrade-from-v103.md)。

### 方式三：本地开发

依赖：Node.js 24+、pnpm、PostgreSQL 16+（推荐使用 compose 中的 `db` 服务）。

```bash
git clone https://github.com/huangjunsen0406/xiaozhi-mcphub.git
cd xiaozhi-mcphub
pnpm install

# 启动本地数据库（可选，使用仓库 compose 的 db）
docker compose up -d db

# 设置数据库连接（或写入 .env）
export DB_URL="postgres://xiaozhi:xiaozhi123456@localhost:5432/xiaozhi_mcphub"

# 同时启动后端（:3000）与前端（Vite :5173）
pnpm dev
```

访问前端开发站点：`http://localhost:5173`（前端通过代理访问后端 `:3000`）。本地开发模式（`NODE_ENV=development`）下，未设置 `ADMIN_PASSWORD` 时默认管理员为 `admin` / `admin123`。

## 🗺️ 智能路由（可选）

将 `SMART_ROUTING_ENABLED` 设为 `true` 并提供 `OPENAI_API_KEY` 即可启用。系统会使用 `pgvector` 进行向量存储与索引，在无向量数据时自动跳过索引构建，后续由向量服务补足。

## 🖥️ 控制台功能（前端）

- Dashboard：概览与状态
- Servers：服务器与工具管理
- Groups：分组与分配
- Users：用户与权限（管理员）
- Logs：实时与历史日志
- Settings：系统配置（含智能路由）
- Xiaozhi Endpoints：小智端点管理
- Market：从社区市场检索与安装 MCP 服务器

## 📦 默认内容与初始化

- 默认管理员：用户名 `admin`。生产/Docker 首次空库启动时，若设置了 `ADMIN_PASSWORD` 则使用该密码，否则自动生成随机密码并输出到启动日志（通过 `docker logs` 查看）；`admin123` 仅用于本地开发模式（`NODE_ENV=development`）。
- 默认 MCP 服务器：amap / playwright / fetch / slack（可在控制台修改与配置 ENV）

## 📄 许可（Apache License 2.0）

本项目采用 **Apache License 2.0**。再分发时请保留 `LICENSE` 与 `NOTICE`，并在告知性文件中注明变更。详情见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)。

## 🤝 贡献

欢迎提交 Issue / PR 改进功能与文档。提交前请先阅读代码风格与测试约定。

## 🔗 相关链接

- 本项目：<https://github.com/huangjunsen0406/xiaozhi-mcphub>
- 小智 AI 平台：<https://xiaozhi.me>
- Model Context Protocol：<https://modelcontextprotocol.io>
