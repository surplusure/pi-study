# 1. 从源码跑起原始仓库

> 本篇目标：在**不改上游代码**的前提下，把本地克隆的 Pi 仓库从源码启动起来，确认运行环境可用。
> 按学习计划，这一步在 `main` 分支上完成；等环境跑通后，再从 `main` 检出当日学习分支。

## 1.1 本次要确认的事

- 仓库位置、当前分支、工作区状态
- 本机 Node / npm 版本满足要求
- 依赖安装成功
- Pi 的交互界面能正常打开
- （可选）能登录模型并发出第一条请求

## 1.2 前置条件检查

| 要求 | 检查命令（PowerShell） | 说明 |
|---|---|---|
| Node.js `>= 22.19.0` | `node -v` | 本机当前为 `v22.23.2`，满足要求 |
| npm | `npm -v` | 本机当前为 `10.9.8` |
| 终端 | 建议 Windows Terminal | 旧版 conhost 有已知显示问题，见 1.11 |
| Git Bash（可选） | `git --version` | Pi 内置 `bash` 工具在 Windows 上默认找 Git Bash |

> 注意：`apps/p4` 要求 Node `>= 26.3.1`。本篇只运行 `coding-agent` 命令行，Node 22 即可；安装时出现的 p4 engine 警告可以忽略。

## 1.3 步骤一：确认分支与位置

```powershell
cd "D:\agent study\pi-study\pi"
git status --short --branch
git log --oneline -1
```

预期：当前在 `main` 分支，工作区干净。后续学习改动都应该在学习分支上进行，`main` 保持与上游同步。

## 1.4 步骤二：安装依赖

```powershell
npm install --ignore-scripts
```

说明：

- 上游官方推荐 `--ignore-scripts`，即不执行依赖包的生命周期脚本；本仓库的供应链规范也要求这样安装（根目录 `.npmrc` 中 `save-exact=true`、`min-release-age=2`）。
- 安装过程中若出现 `@earendil-works/p4` 的 `EBADENGINE` 警告（要求 Node `>=26.3.1`），本篇用不到 p4，直接忽略。
- 如果之前安装被中断过、运行时报一堆"找不到模块 / 模块不完整"，先把这条命令重跑一遍；仍不正常再考虑删除 `node_modules` 后重装。**不要删除 `package-lock.json`**，它是依赖版本的基准。

## 1.5 步骤三：水化模型目录数据（新克隆必需），按需构建产物

`packages/ai/src/providers/data/*.json` 是**生成出来的模型目录数据，被 gitignore，仓库里不带**。新克隆直接启动会报：

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../providers/data/amazon-bedrock.json'
```

先在仓库根目录水化一次（联网拉取 models.dev / OpenRouter / Vercel / NVIDIA / Radius 等上游目录）：

```powershell
npm run hydrate:model-data
```

成功时结尾会看到 `Hydrated JSON model values under src/providers/data/`，并打印各 provider 的模型统计。这些数据只在本机生成，不要提交。

需要构建产物时再跑（`npm run build` 也会先刷新模型数据，再按顺序构建所有包）：

```powershell
npm run build          # 刷新模型数据后，按依赖顺序构建所有包
npm run build:offline  # 不联网，使用已有模型数据构建
```

什么时候需要构建：直接从源码启动时，如果报某个包缺少 `dist/` 产物，再回来跑这条构建。
构建顺序固定为：telemetry → schema → chord → tui → codemode → mcp → ai → durable → env → agent → coding-agent。

## 1.6 步骤四：从源码启动 Pi

### Windows（PowerShell）

```powershell
# 方式一：直接运行脚本
.\pi-test.ps1

# 方式二：通过 .bat 调用（自动带 -ExecutionPolicy Bypass，绕开 PowerShell 执行策略拦截）
.\pi-test.bat

# 方式三：清掉本机已有的 API key 环境变量，避免误用旧凭据
.\pi-test.ps1 --no-env
```

如果直接运行 `.ps1` 被执行策略拦截，可以用：

```powershell
powershell -ExecutionPolicy Bypass -File .\pi-test.ps1
```

### POSIX（Git Bash / WSL / macOS / Linux）

```bash
./pi-test.sh
./pi-test.sh --no-env
```

### 启动原理

这些脚本等价于下面这条命令，借助 `source-resolver` 把 workspace 内部包的别名直接指向源码（`src/`），因此通常**不需要先打包成 dist**：

```text
node --import packages/coding-agent/src/experimental/source-resolver.ts \
     packages/coding-agent/src/cli.ts
```

### 预期看到什么

成功启动后进入交互界面：顶部是对话记录区，底部是输入编辑器，状态栏显示当前目录、模型、会话、上下文占用等信息。退出按 `Ctrl+C`。

## 1.7 步骤五：接入模型

进入界面后：

- 输入 `/login`，选择 provider，按提示完成订阅 OAuth 登录，或粘贴 API key。
- `/model` 切换可用模型；`/thinking` 调整推理强度；`/logout` 清除已保存的凭据。
- 也可以先在启动前设置环境变量（PowerShell 示例）：

```powershell
$env:OPENAI_API_KEY = "sk-..."
```

常用 provider 对应的环境变量（完整列表见上游 `providers.md`）：

| Provider | 环境变量 |
|---|---|
| Anthropic | `ANTHROPIC_API_KEY` |
| OpenAI | `OPENAI_API_KEY` |
| Google Gemini | `GEMINI_API_KEY` |
| Groq | `GROQ_API_KEY` |
| Mistral | `MISTRAL_API_KEY` |
| xAI | `XAI_API_KEY` |
| OpenRouter | `OPENROUTER_API_KEY` |
| DeepSeek | `DEEPSEEK_API_KEY` |
| NVIDIA NIM | `NVIDIA_API_KEY` |

> 没有任何凭据时，界面仍然可以打开，但发消息会报未认证。学习阶段先用自己手头已有的 provider 即可。

## 1.8 步骤六：发出第一条任务

在编辑器里输入一个简单任务，例如：

```text
解释一下这个仓库的目录结构，以及怎么跑检查。
```

常用操作对照：

| 操作 | 按键 |
|---|---|
| 发送消息 | `Enter` |
| 输入换行 | `Shift+Enter` |
| 展开 / 收起工具输出 | `Ctrl+O` |
| 显示 / 隐藏思考块 | `Ctrl+T` |
| 中止当前任务 | `Escape` |
| 任务结束后追加一条消息 | `Alt+Enter` |
| 打开斜杠命令菜单 | 输入 `/` |
| 插入文件 / 图片路径 | 输入 `@` |

## 1.9 其他运行方式（对照了解，不必全做）

这些是上游支持的启动形态，先建立概念即可，后面学到对应模块再细拆：

```powershell
# 全局 npm 安装（独立于本源码仓库）
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
pi --version
pi

# 一次性脚本模式：跑完输出最终文本后退出
pi --print "Summarize this repository"

# JSON 事件流模式：把结构化事件写成 JSONL
pi --mode json "Inspect this repository" > events.jsonl

# RPC 模式：stdin 收命令、stdout 回响应和事件
pi --mode rpc

# 恢复当前目录最近一次会话
pi --continue
```

## 1.10 配置与会话数据落在哪里

- 用户级目录：`~/.pi/agent`（Windows 下为 `%USERPROFILE%\.pi\agent`），存放 `settings.json`、`keybindings.json`、`mcp.json`、`models.json`、`auth.json`，以及 `extensions/`、`skills/`、`prompts/`、`themes/`。
- 项目级目录：工作目录下的 `.pi/`，加载前需要通过项目信任（project trust）。
- 会话以 JSONL 文件自动保存；`--continue` / `/resume` 用于恢复。
- 常用进程环境变量：

| 变量 | 作用 |
|---|---|
| `PI_CODING_AGENT_DIR` | 覆盖配置目录 |
| `PI_CODING_AGENT_SESSION_DIR` | 覆盖会话存储目录 |
| `PI_OFFLINE` | 关闭启动时对 pi.dev 的联网请求（版本检查、模型目录刷新） |
| `PI_SKIP_VERSION_CHECK` | 仅跳过启动时的版本检查 |
| `HTTP_PROXY` / `HTTPS_PROXY` | 配置出站代理 |

## 1.11 常见报错与排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| `EBADENGINE` 警告，提示 p4 需要 Node `>=26.3.1` | 本机 Node 22，p4 包引擎要求更高 | 本篇用不到 p4，忽略 |
| 启动后 `bash` 工具报找不到 shell | Windows 上未安装 Git Bash | 安装 Git for Windows；或在 `settings.json` 用 `shellPath` 指定 bash 路径 |
| 报某个包缺少 `dist/` 产物 | 未构建产物 | 回到 1.5 跑 `npm run build`（或 `build:offline`） |
| 报缺 `providers/data/<provider>.json` | 模型目录数据未水化（gitignored，新克隆不带） | 跑 `npm run hydrate:model-data`（见 1.5） |
| 启动时卡在版本检查 / 模型目录刷新 | 网络受限或无法访问 pi.dev | 启动前设 `$env:PI_OFFLINE="1"`；或配置 `HTTPS_PROXY` 代理 |
| 界面里出现 `;0;rgb:0000/0000/0000` 这类控制字符 | 终端 conhost 版本过旧 | 换 Windows Terminal；或启动时加 `--tui-mode regular` |
| 模块报错、依赖不完整 | 之前的安装被中断 | 重跑 `npm install --ignore-scripts` |
| `./test.sh` 提示缺 `rg` / `fd` | 全量测试前置工具未装 | 本篇不跑全量测试；需要时安装 ripgrep 和 fd |

> 操作中如果遇到报错，把**终端截图或报错文本**发给 AI，再对照本篇和上游文档定位。

### 1.11.1 本机实际遇到的报错记录（2026-12-17）

以下两条是在本机第一次从源码启动时实际碰到的，按顺序记录，方便以后重装 / 换机器时对照。

**报错 1：缺少裸依赖 `cross-spawn`**

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'cross-spawn'
imported from D:\agent study\pi-study\pi\packages\coding-agent\src\utils\child-process.ts
```

- 原因：之前 `npm install` 被中断过，`node_modules` 处于半装状态，`cross-spawn` 包目录只剩 `lib/`，缺 `package.json` 和入口文件。
- 处理：在 `pi\` 根目录重跑 `npm install --ignore-scripts`，把半装的依赖补全。

**报错 2：缺少模型目录数据 `amazon-bedrock.json`**

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module
'D:\agent study\pi-study\pi\packages\ai\src\providers\data\amazon-bedrock.json'
imported from D:\agent study\pi-study\pi\packages\ai\src\providers\amazon-bedrock.models.ts
```

- 原因：`packages/ai/src/providers/data/*.json` 是生成出来的模型目录数据，被 gitignore，克隆仓库时不带；而 `amazon-bedrock.models.ts` 静态 `import` 这个 JSON，文件不存在就启动失败（和依赖缺包无关，重装 `node_modules` 也解决不了）。
- 处理：在 `pi\` 根目录跑 `npm run hydrate:model-data`，联网把 45 个 provider 的模型目录 JSON 水化到 `packages/ai/src/providers/data/`（成功结尾：`Hydrated JSON model values under src/providers/data/`）。

> 判断口诀：报错里 `Cannot find package 'xxx'` 多半是依赖没装全；`Cannot find module '.../data/xxx.json'` 多半是生成数据没水化。

## 1.12 本篇学习记录（留待填写）

- 实际 Node / npm 版本：
- 实际使用的启动命令：
- 界面与状态栏观察到的内容：
- 遇到的报错与解决方式：

## 1.13 上游参考文档（仓库内相对路径）

- `README.md` — 仓库总览、包表、开发命令
- `packages/coding-agent/docs/quickstart.md` — 官方快速上手
- `packages/coding-agent/docs/usage.md` — 交互界面操作
- `packages/coding-agent/docs/cli.md` — 命令行参数与各运行模式
- `packages/coding-agent/docs/windows.md` — Windows 环境与终端注意事项
- `packages/coding-agent/docs/providers.md` — 模型 provider 与凭据
- `packages/coding-agent/docs/environment-variables.md` — 全部环境变量
- `packages/coding-agent/docs/sessions.md` — 会话、分支与恢复
