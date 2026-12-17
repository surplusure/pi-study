# AGENTS.md — Pi 学习项目的背景知识与协作约定

本文件是本学习项目的"上岗文档"。每次新对话开始时先读完本文件再动手。
它写给 AI Agent 看，也写给用户随时查阅。

---

## 1. 项目定位与目录布局

```
D:\agent study\pi-study\          ← 工作区根目录（本文件所在位置；自身是 git 仓库，remote origin = https://github.com/surplusure/pi-study）
├── AGENTS.md                     ← 本文件：整个学习项目的背景知识与约定
├── pi\                           ← 上游 Pi 代码仓库的本地克隆（学习对象 / 参考源码；独立 fork 仓库，被根 .gitignore 排除，不纳入 pi-study）
└── c-pi\                         ← 学习工作区（自己动手复刻、写文档的地方）
    └── docs\                     ← VitePress 文档站：所有学习文档放这里
```

- **上游原始仓库**：https://github.com/earendil-works/pi
- **用户的 Fork**：https://github.com/surplusure/pi
- **`pi\` 目录**：Fork 后的本地克隆，主分支 `main`，本地检出后用于对照学习。
- **`c-pi\` 目录**：学习专用目录。学习的最终产物（复刻代码、文档）都放在这里。

### 当前状态快照（2026-12-17 核对）

| 项 | 状态 |
|---|---|
| `pi` 仓库分支 | 只有本地 `main`（跟踪 `origin/main`） |
| `pi` 当前 HEAD | `720f8b87a` — `feat(p4): share request forms between the Inbox and transcript (ERNDL-1280)`（2026-12-17） |
| `pi` 的 remote | `origin` = `https://github.com/surplusure/pi.git`（fork）；`upstream` = `https://github.com/earendil-works/pi.git`（上游） |
| 学习分支 `pi-1006-2026` | **本地与远端都尚未存在**（待用户确认后创建） |
| `c-pi` | 已初始化 VitePress 文档站（`docs/`），第 1 篇《从源码跑起原始仓库》已完成；本地 dev 地址 `http://localhost:5173/` |
| `pi` 依赖 | 依赖已安装；模型目录数据已水化（`npm run hydrate:model-data`，45 个 provider JSON）；可从源码启动 `.\pi-test.ps1` |
| 本机环境 | Windows；Node `v22.23.2`、npm `10.9.8`（满足根仓库 `node >= 22.19.0`） |
| Pi 版本 | 各 workspace 包统一为 `1.10.0` |

> 注意：不要擅自修改 git remote、不要擅自创建/删除分支或提交。涉及 git 写操作前先向用户确认。

---

## 2. 上游仓库 Pi 是什么

Pi（`@earendil-works/pi-coding-agent`）是一个**最小化、可扩展的终端 AI 编程 Agent（agent harness）**。
给一个目标和文件夹，它就能读文件、跑命令、改代码，完成多步任务。它不是"全家桶"，默认不带 sub-agent、plan mode 这类功能，而是让你通过扩展/技能/包按自己的工作流定制它。

一个 npm monorepo（`workspaces: packages/*, apps/*`），Node `>= 22.19.0`，TypeScript（Node 原生 strip-types 风格，见 §7），测试用 Vitest（`packages/tui` 用 `node:test`）。

### 2.1 包一览（`packages/`）

| 目录 | 包名 | 职责 |
|---|---|---|
| `ai` | `@earendil-works/pi-ai` | 统一的多厂商 LLM API：OpenAI / Anthropic / Google / Bedrock / Azure / Groq / Mistral / xAI / OpenRouter / DeepSeek / Kimi / MiniMax / Qwen / ZAI / Radius 等；OAuth、auth 解析、token/成本统计、图片生成、分类器、模型目录（`src/models.generated.ts` 由 `catalog/` 生成） |
| `agent` | `@earendil-works/pi-agent-core` | 有状态的 Agent 运行时：agent loop、工具调用、事件流、上下文转换（`transformContext` → `convertToLlm`） |
| `coding-agent` | `@earendil-works/pi-coding-agent` | **主角**：Pi 命令行编程 Agent，内置 read / bash / edit / write 等工具、会话管理、TUI、RPC、SDK |
| `tui` | `@earendil-works/pi-tui` | 终端 UI 库：差分渲染、CSI 2026 同步输出、行内图片、组件库（Editor、Markdown、SelectList、SettingsList、ScrollView 等） |
| `codemode` | `@earendil-works/pi-codemode` | QuickJS-WASM 沙箱，执行模型写的 JS 脚本，能力只有注入的 `tools.*`；coding-agent 的 `codemode` 工具基于它 |
| `mcp` | `@earendil-works/pi-mcp` | 独立 MCP（Model Context Protocol）客户端：stdio / Streamable HTTP 传输、工具/资源调用、OAuth |
| `schema` | `@earendil-works/pi-schema` | JSON Schema 构建器 + 无 eval 的编译校验（Draft 2020-12 / 7） |
| `telemetry` | `@earendil-works/pi-telemetry` | 厂商无关的遥测契约：span / metric / 上下文传播、内存参考实现 |
| `chord` | `@earendil-works/chord` | 跨进程对象运行时：contract、document、store、link、插件热重载、HTTP、worker、web/terminal 客户端（约 1000 行/文件的风格约束见 §7） |
| `durable` | `@earendil-works/pi-durable` | 持久化 Agent 运行时（实验性）：会话 / 任务 / 文档落盘，进程崩溃后可恢复；依赖 `chord` |
| `env` | `@earendil-works/pi-env` | 远程执行环境：Rust daemon（`daemon/`，SSH 部署）+ `RemoteExecutionEnv` / `LocalExecutionEnv` |
| `evals` | `@earendil-works/pi-evals` | 评测集与评测运行器 |

### 2.2 应用一览（`apps/`）

| 目录 | 说明 |
|---|---|
| `p4` | "One Pi per person"：本机 Pi 服务器 + 每会话一个 worker，命令 `p4`（start/status/stop/apply/plugin …），基于 Chord + Durable；**需要 Node 26.3.1+**；Active 项目 |
| `p2` | 旧的原型：自托管 Pi Durable Web UI（Chord 插件组成），README 标注 EXPERIMENTAL、将被 p4 取代。需 `npm run hydrate:model-data`、Rust/Cargo 构建 `packages/env` daemon |
| `p4-mac` / `p4-windows` | p4 的原生壳：macOS SwiftUI+WebView（macOS 26.2+，Apple Silicon）；Windows C# WinUI 3 + WebView2 |
| `p2-mac` | p2 的 macOS 菜单栏 + WKWebView 壳（spike） |

### 2.3 根目录杂项

- `packages/coding-agent/docs/` — 官方用户/开发文档（功能最全，见 §6 索引）
- `packages/chord/docs/`、`packages/durable/docs/`、`packages/env/docs/`、`apps/p4/docs/`、`apps/p2/docs/` — 各自的架构与规范文档
- `.pi/` — Pi 自己开发这个仓库时用的扩展 / 技能 / 提示词（例如 `.pi/skills/release.md`、`github-work.md`、`interactive-testing.md`）
- `scripts/` — 构建、打包、检查、发布脚本
- `nix/`、`flake.nix` — Nix 构建
- 根文件：`AGENTS.md`（上游自己的开发规则）、`CONTRIBUTING.md`、`SECURITY.md`、`package.json`、`tsconfig.json`、`vitest.*.ts`、`biome.json`
- 启动脚本：`pi-test.sh` / `pi-test.ps1` / `pi-test.bat` — 直接从源码运行 Pi；`test.sh` — 隔离环境下跑全量测试

---

## 3. 功能地图（Pi 到底有哪些能力）

### 3.1 五种使用/集成形态（同一套 agent + session 内核）

| 形态 | 说明 | 文档 |
|---|---|---|
| 交互模式（Interactive TUI） | 终端聊天式界面，实时渲染流式输出、工具调用、diff、审批 | `usage.md`、`tui.md`、`keybindings.md` |
| Print 模式 | 一次执行一个 prompt，输出最终文本，适合脚本 | `cli.md` |
| JSON 事件流模式 | 一次运行以 JSONL 向外输出结构化事件 | `json.md` |
| RPC 模式 | stdin 收 JSONL 命令、stdout 回响应和事件，外部进程控制 Pi | `rpc.md`、`rpc-commands.md`、`rpc-extension-ui.md` |
| TypeScript SDK | 在应用进程内创建、控制 agent session | `sdk.md` |

### 3.2 内置工具（`packages/coding-agent/src/core/tools/`）

- `read` — 读文件（支持偏移/行数，图像等）
- `bash` — 执行 shell 命令（Windows 下另有 `powershell` 工具）
- `edit` — 精确字符串替换编辑（带 diff 渲染）
- `write` — 写文件
- `grep` / `find` / `ls` — 搜索与列目录
- `codemode` — 模型写 JS 脚本在 QuickJS 沙箱中批量编排工具调用（`--enable-codemode` 等开关控制）
- `tool-search` — 工具太多时按需检索暴露工具
- `mcp` — 通过 MCP 服务器接入的外部工具（`mcp.json` 配置，OAuth，资源）

### 3.3 会话与上下文

- 会话以 **JSONL 文件**持久化，条目组成**树**；每个条目有 id 和 parent；当前条目决定"活跃分支"
- 支持继续、分支（branch）、fork、clone、切换会话（sessions 选择器）
- **Compaction（压缩）**与 **Branch Summarization（分支摘要）**：插入摘要条目替换后续请求中的旧消息，原始条目保留在树中（`compaction.md`）
- 上下文文件：`AGENTS.md` / `CLAUDE.md`（含 `override` 变体）、`SYSTEM.md`、`APPEND_SYSTEM.md`
- 导出/分享会话：HTML 导出（`core/export-html/`）、`pi-share-hf` 分享
- 项目信任（project trust）：决定是否加载项目级 `.pi` 资源

### 3.4 扩展体系

- **Extensions**：TypeScript 模块，进程内运行，通过工厂函数注册工具、命令、快捷键、provider、事件处理器、渲染器、UI；用 `jiti` 加载（`docs/extensions.md`，`core/extensions/`）
- **Skills**：按需加载的指令包（`SKILL.md` + 支持文件），`docs/skills.md`
- **Prompt Templates**：可复用提示词模板，展开为斜杠命令，`docs/prompt-templates.md`
- **Themes**：终端配色主题，`docs/themes.md`
- **Pi Packages**：把以上资源打包，经 npm 或 git 分发安装，`docs/packages.md`
- **MCP Servers**：`mcp.json`（用户级 `~/.pi/agent/mcp.json` 与项目级 `.pi/mcp.json`），`docs/mcp.md`
- **Codemode**：`docs/codemode.md`

### 3.5 模型与 Provider（`packages/ai`）

- 多 provider 统一接口：流式/非流式、thinking/reasoning 级别、工具调用、图片输入/生成、分类器
- 认证：环境变量 API key、OAuth（支持订阅登录，如 Anthropic/Google/OpenAI Codex 等）、`auth.json` 凭据存储、`/login`
- `models.json` 自定义兼容端点 / 模型覆盖；模型目录（`catalog/` → 生成 `models.generated.ts`，勿手改生成文件）
- virtual models、模型解析与回退、模型请求重试与退避

### 3.6 配置与数据目录

- 用户目录 `~/.pi/agent`（可用 `PI_CODING_AGENT_DIR` 覆盖）：`settings.json`、`keybindings.json`、`mcp.json`、`models.json`、`auth.json`、`extensions/`、`skills/`、`prompts/`、`themes/`
- 项目目录 `.pi/`（需项目信任）：`settings.json`、`mcp.json`、`SYSTEM.md`、`APPEND_SYSTEM.md`、`extensions/`、`skills/`、`prompts/`、`themes/`
- 设置项覆盖：模型/思考强度、交互、工具、会话与上下文、终端显示、网络重试、shell、资源、更新提示（`docs/settings.md`）
- 斜杠命令：`/login`、`/settings`、`/reload`、`/compact`、`/export` 等（`docs/slash-commands.md`）

### 3.7 `coding-agent/src` 结构（复刻时按这个骨架走）

```
packages/coding-agent/src/
├── cli.ts / main.ts / index.ts / rpc-entry.ts / config.ts / migrations.ts / package-manager-cli.ts
├── cli/            # 参数解析、登录/登出、模型列表、会话选择器、项目信任、启动 UI、初始消息
├── core/           # 核心：agent-session.ts（会话运行时）、session-manager.ts、settings-manager.ts、
│                   # system-prompt.ts、resource-loader.ts、model-registry.ts、package-manager.ts、
│                   # skills.ts、prompt-templates.ts、trust-manager.ts、mcp-servers.ts、event-bus.ts …
│   ├── tools/      # 内置工具实现（bash/edit/write/read/grep/find/ls/powershell …）
│   ├── compaction/ # compaction 与 branch-summarization
│   ├── extensions/ # 扩展加载器（jiti-loader、runner、types、virtual-modules）
│   └── export-html/# 会话导出为 HTML（template.html/css/js、ansi-to-html、tool-renderer）
├── modes/          # 运行模式：interactive/、rpc/、print-mode.ts、json-event.ts
├── extensions/     # 内建扩展：codemode/、llama/（本地 llama.cpp）、mcp/、tool-search/
└── utils/          # 39 个工具函数文件（路径、文本、进程、终端等）
```

### 3.8 其他包要点

- `packages/ai/src/`：`api/`、`auth/`、`providers/`（每个厂商一个 `xxx.ts` + `xxx.models.ts`）、`compat/`、`utils/`、`models.ts`、`model-catalog.ts`
- `packages/agent/src/`：`agent.ts`、`agent-loop.ts`、`stream-fn.ts`、`types.ts`、`proxy.ts`
- `packages/durable/src/`：`harness/`、`session/`、`storage/`、`tools/`、`codemode/`、`env/`、`images/`、`tool-search/`
- `packages/chord/src/` 基于垂直切片开发，读 `packages/chord/docs/slices.md` 与 `design.md`

---

## 4. 如何构建、运行、测试（`pi\` 仓库）

所有命令在 `pi\` 目录下执行。**安装、构建等会写文件/联网的命令，执行前按需确认；不要运行 `npm test` / 全量 vitest，除非用户明确要求。**

### 4.1 安装与构建

```powershell
cd "D:\agent study\pi-study\pi"
npm install --ignore-scripts     # 安装所有 workspace 依赖，不跑生命周期脚本（官方推荐方式）
npm run hydrate:model-data       # 水化 gitignored 的模型目录数据 packages/ai/src/providers/data/*.json（新克隆必需，联网）
npm run build                    # 刷新模型数据后按依赖顺序构建所有包
npm run build:offline            # 不联网，用已有模型数据构建
npm run check                    # Biome lint/format + TypeScript 增量检查 + 仓库自带检查（改代码后必跑）
```

- 根 `engines.node >= 22.19.0`；本机 Node v22.23.2 满足。
- 构建顺序固定：telemetry → schema → chord → tui → codemode → mcp → ai → durable → env → agent → coding-agent。
- `npm install` 的 `prepare` 会设置 git hooks（`.husky`）。
- 使用 native 工具链时（非必需）：`build:native:win32` 等。

### 4.2 启动 Pi

```powershell
# 直接从源码启动（无需先 build，source-resolver 把 workspace 包指到 src）
.\pi-test.ps1
.\pi-test.ps1 --no-env          # 清掉所有 API key 环境变量后再启动
.\pi-test.bat                   # 等价于用 Windows PowerShell 调 pi-test.ps1
```

POSIX 下为 `./pi-test.sh`。走 `node --import .../source-resolver.ts .../src/cli.ts`，所以 Node 需支持 strip-types（22.19+ 已满足）。
首次进入交互界面后需 `/login` 或配置 provider API key；无 key 时仍可运行测试（coding-agent 测试离线用 faux provider）。
其他运行方式：`npm run eval`（评测）、`npm run profile:tui`、`npm run profile:rpc`。

### 4.3 测试

```powershell
./test.sh                        # POSIX 全量非 e2e 测试（需要 rg、fd 在 PATH）；Windows 上建议在 Git Bash/WSL 跑，或按文件跑 vitest
```

单文件测试（在对应包目录下）：

```powershell
node "<repo>/node_modules/vitest/dist/cli.js" --run test/specific.test.ts   # vitest 包
node --test test/specific.test.ts                                           # packages/tui（node:test）
```

- 不要直接跑全量 vitest（会激活依赖环境变量的 e2e 测试）。
- `packages/coding-agent/test/suite/` 用 `test/suite/harness.ts` + faux provider，不用真实 API。
- `apps/p2`、`apps/p4` 有各自独立的 `npm test` / 检查命令，且不在根 `npm run check` 覆盖范围内。
- 根 `test:scripts`：`node --test scripts/*.test.mjs scripts/*.test.ts`。

---

## 5. 学习工作流（Git 分支与同步策略）

### 5.1 约定

- `pi\` 的 `main` 分支 = 用户的 fork 主干，保持与上游 `earendil-works/pi` 的 `main` 同步，**不在 main 上做学习改动**。
- 学习分支命名规范：**`pi-MMDD-YYYY`**，`MMDD` 是月日，`YYYY` 是年份。
  - 例：`pi-1006-2026` = 2026 年 10 月 6 日的学习分支（当前检出的那个）。
- 每日流程：
  1. 从上游同步到 fork 的 `main`（fetch 上游 → 快进 main → 推送到 fork）
  2. 基于最新 `main` 检出当日学习分支 `pi-MMDD-YYYY`
  3. 在新分支上学习/复刻，并可与 `main`、与上一个学习分支 diff，看清"最近上游更新了哪些代码"，据此安排学习内容

### 5.2 命令参考（需要用户确认后再执行）

当前 `pi\` 的 remote 已配置：`origin` 指向 fork（surplusure/pi），`upstream` 指向上游（earendil-works/pi）。同步命令如下（执行前先问用户）：

```powershell
# 方案 A：origin 改为 fork，upstream 指向上游（常见做法）
git remote set-url origin https://github.com/surplusure/pi.git
git remote add upstream https://github.com/earendil-works/pi.git

# 同步上游 → fork main
git fetch upstream
git switch main
git merge --ff-only upstream/main
git push origin main

# 从 main 检出当日学习分支
git switch -c pi-1226-2026 main

# 对比学习分支与 main / 上一学习分支
git log --oneline main..HEAD
git diff main..HEAD --stat
git diff <上一个学习分支>..HEAD --stat
```

（若用户已配置过 fork remote 名称，以实际为准。）

---

## 6. 上游文档索引（`pi\packages\coding-agent\docs\`）

| 文档 | 内容 |
|---|---|
| `index.md` / `quickstart.md` | 总览、快速上手 |
| `how-pi-works.md` | 架构总览：agent loop、上下文、会话树、接口、扩展、信任 |
| `usage.md` | 交互模式使用 |
| `cli.md` | 命令行参数、各模式、`pi` 子命令（package/credential/mcp 等） |
| `json.md` / `rpc.md` / `rpc-commands.md` / `sdk.md` | 程序化接口 |
| `sessions.md` / `session-format.md` / `compaction.md` | 会话、JSONL 格式、压缩 |
| `configuration.md` / `settings.md` / `models.md` / `providers.md` / `models-configuration.md` / `custom-provider.md` | 配置、设置项、模型与 provider |
| `extensions.md` / `skills.md` / `prompt-templates.md` / `themes.md` / `packages.md` / `mcp.md` / `codemode.md` | 扩展体系 |
| `slash-commands.md` / `keybindings.md` / `environment-variables.md` | 交互参考 |
| `security.md` / `containerization.md` / `windows.md` / `terminal-setup.md` | 安全与平台 |
| `tui.md` | TUI 说明 |

其他重要上游文档：`pi\README.md`（仓库总览、包表、开发命令、供应链说明）、`pi\AGENTS.md`（上游开发规则）、各包 `README.md`、`packages/chord/docs/design.md` & `slices.md`、`apps/p4/README.md` 及 `apps/p4/docs/README.md`（阅读路径）。

---

## 7. 上游开发规则摘要（在 `pi\` 内改动或复刻时必须遵守）

来自 `pi\AGENTS.md`，完整版以其为准：

- **代码规范**：不用 `any`（除非绝对必要）；禁止内联动态 `import()`，只用顶层 import；用带 tag 的联合类型而非 `in` 区分（信任边界除外）；不做 TypeScript 已保证的类型运行时检查；不靠 `JSON.stringify` 比较值。
- **只用可擦除的 TS 语法**（Node strip-types 模式）：不用 `enum`、`namespace`、参数属性、`import =` 等需要 JS emit 的写法（根配置覆盖的 `packages/*/src`、`packages/*/test`、`coding-agent/examples`）。
- **资源路径**：`coding-agent` 内通过 `src/config.ts` 的辅助函数取包内资源，不要直接用 `__dirname`。
- **模型数据**：不手改 `packages/ai/src/models.generated.ts`，改 `packages/ai/catalog/` 再生成；`packages/ai/src/providers/data/` 被 gitignore。
- **改动后检查**：跑 `npm run check`（全量输出、不截尾）；pre-commit 也会跑。测试文件改动后要跑对应测试并迭代通过。
- **密钥默认值**：不要硬编码按键判断，加到 `TUI_KEYBINDINGS`（`packages/tui`）或 `APP_KEYBINDINGS`（`packages/coding-agent`）。
- **Git 安全**：不跑 `git reset --hard` / `git checkout .` / `git clean -fd` / `git stash` / `git add -A` / `git add .` / `git commit --no-verify`；提交只 `git add <明确路径>`；未经用户要求不提交。
- **测试工作进程共享**：共享 worker 的测试文件不得给后续文件留残留（用 `vi.stubEnv` / `vi.stubGlobal` / `vi.spyOn`）。
- **Chord 代码风格**（`packages/chord/src`）：一文件一概念、导出带一行文档注释、短函数、不做防御性代码、按垂直切片（slices）推进，详见 `packages/chord/docs/`。
- **依赖/安装**：`npm install --ignore-scripts` / `npm ci --ignore-scripts`；lockfile 变更需 `PI_ALLOW_LOCKFILE_CHANGE=1` 才能提交。

---

## 8. 学习方法与给 AI 的协作规则（本项目核心）

用户的设定：

1. **用户不手写代码，所有代码由 Agent 生成；但用户会逐行读代码。** 所以代码必须清晰、短小、贴近上游原版，避免炫技。
2. **学习从项目启动开始，一步一步把 Pi 重新搭建一遍**，目录结构要**完整复刻**上游（`c-pi` 里的复刻结构对应 `pi` 的 `packages/*`、`apps/*` 骨架）。
3. **功能拆到最小粒度，迭代推进**：每次只学/实现一个最小功能点，能运行、能验证，再进入下一个。
4. 先**完整了解上游**：有哪些功能、怎么运行、功能点有哪些，建立全局地图（本文件 §2–§4 就是这张地图），再逐个复现。
5. **学习文档全部放 `c-pi\docs\`**，由 **VitePress** 文档站承载（站点根目录 `c-pi\`，配置 `docs\.vitepress\config.mts`）。常用命令：

   ```powershell
   cd "D:\agent study\pi-study\c-pi"
   npm run docs:dev      # 本地开发，默认 http://localhost:5173/
   npm run docs:build    # 生产构建到 docs/.vitepress/dist/
   npm run docs:preview  # 预览构建产物
   ```
6. 每次开始/切换对话时，AI 先读本文件恢复上下文；如果实际状态（分支、目录、进度）与 §1 快照不一致，以用户当下说明为准并更新本文件。

### 每个学习步骤建议的交付格式（AI 生成内容时）

- **目标**：这一步要实现的最小功能是什么
- **上游对照**：对应 `pi\` 里的哪些文件/入口/调用链（给出路径）
- **实现**：在 `c-pi\` 中生成的最小代码（保持与上游相同的目录结构）
- **运行验证**：怎么运行、预期看到什么
- **与上游的差异 / 留到后面再做的部分**：明确边界，不提前堆代码
- **文档**：同步写入 `c-pi\docs\`（Markdown）

### 节奏约定

- 回答用中文；先给结论，再给依据；代码讲解紧贴问题，不灌水。
- 不一次跨多个功能点；用户读完、确认后再进入下一步。
- 涉及耗时长或改变环境的操作（安装依赖、构建、git 写操作、发布）先说明再执行。
- 上游代码只是参考，不要改动 `pi\` 仓库里的文件（除非用户明确要求）。

---

## 9. 待办 / 下一步

- [x] 在 `pi\` 的 `main` 上安装依赖并成功启动（`npm install --ignore-scripts` → `npm run hydrate:model-data` → `.\pi-test.ps1`）；两条实际报错（缺 `cross-spawn`、缺 `providers/data/*.json`）已记入 `c-pi/docs/getting-started/run-from-source.md`
- [ ] 确认 `pi-1006-2026` 学习分支（当前本地不存在；remote 已配好：origin=fork，upstream=上游）
- [x] 用 VitePress 初始化 `c-pi\docs`，完成第 1 篇《从源码跑起原始仓库》
- [ ] 建立功能拆解清单（按最小粒度排列的学习路线），写入 `c-pi\docs`
- [ ] 从第 1 步开始：复刻项目骨架与最小启动流程