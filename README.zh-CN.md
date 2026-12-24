# Owner Agent Scaffold

[English](README.md) · [MIT License](LICENSE)

一套与具体 Agent harness 解耦的 Owner Agent 标准脚手架。它把目标澄清、风险分级、设计契约、委派、独立只读审查、真实产物验证、测量纪律和结构沉淀落成可直接使用的文件与命令。

模型选择由当前 harness 配置决定，本脚手架不推荐任何模型。

## 包含什么

- 精简的 Owner 契约，包含 L0-L3 风险分级、硬升档规则和模式路由。
- 7 个按需加载的小 playbook：intake、design、delegate、review、verify、release、reflect。
- 9 个只在产出对应工件时使用的模板。L0/L1 不写 Markdown 设计文档，直接在任务记录中把失败测试、diff 和真实命令输出作为契约。
- 自带 `owner-mode` skill，可直接安装到支持 skills 的 harness。
- 通用适配器和可选 Orca 适配器。
- 零依赖初始化、校验、Worker 范围检查和证据检查脚本。
- 仓库自身的 `verify-owner-agent-scaffold` 项目内验证 skill。
- 测试与 GitHub Actions。

## 核心闭环

```mermaid
flowchart LR
  A[复述需求] --> B[Sharpen 与定档]
  B --> C[写设计契约]
  C --> D[委派 Worker]
  D --> E[验证真实产物]
  E --> F[决定或发布]
  F --> G[复盘并固化机制]
  G -.-> A
```

## 快速开始

```bash
git clone https://github.com/tony-sha/owner-agent-scaffold.git
cd owner-agent-scaffold
cp profile.example.json profile.local.json
# 编辑 profile.local.json
node scripts/init.mjs --profile profile.local.json --target ./my-owner --adapter generic
node scripts/validate.mjs --target ./my-owner
```

`my-owner/` 与 `profile.local.json` 已被 Git 忽略，仓库校验会跳过这些本地输出。

Orca 机器人目录可以使用可选适配器：

```bash
node scripts/init.mjs --profile profile.local.json --target /path/to/bot-home --adapter orca
```

Orca 适配器只写入 `SOUL.md`、`MEMORY.md` 和 `skills/owner-mode/`，不会修改 Orca 管理的 `AGENTS.md`、`CLAUDE.md` 和 `bot.json`。

## 在其他 harness 中使用

把 `skills/owner-mode/` 复制到 harness 支持的 skills 目录。若 harness 读取根指令文件，把 `adapters/generic/AGENTS.snippet.md` 粘贴到 `AGENTS.md`、`CLAUDE.md` 或系统提示词。核心契约全部是纯 Markdown，没有运行时依赖。

## 运行态校验

skill 自带两个零依赖脚本，把原本只靠文字约定的契约变成可执行检查：

```bash
node skills/owner-mode/scripts/check-worker-scope.mjs \
  --repo /path/to/project --brief worker-brief.md --base main

node skills/owner-mode/scripts/check-evidence.mjs \
  --repo /path/to/project --report evidence-report.md
```

`check-worker-scope.mjs` 读取 Worker Brief 的 `<!-- scope:start -->` 块，把声明的仓库相对路径或 glob 与 `git diff --name-only` 对比（拒绝 `src/` 这类末尾斜杠写法并提示改为 `src/**`；传入 `--head <ref>` 可比较两个 commit）。`check-evidence.mjs` 校验报告中的 commit SHA 是否指向 `HEAD`（或 `--head`）、工作区是否干净（自动忽略报告文件本身，可用 `--allow-dirty` 放行），并要求至少有一条退出码为 `0` 的完整命令记录（可用 `--allow-nonzero-exit` 放行）。两者失败时都会以非零状态退出并说明原因。

## 设计来源

本脚手架受 Lauren Tan 的 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 与项目内形成的 L0-L3 Owner Agent 工作流启发，是独立整理与实现，与 pstack 官方无隶属或背书关系。

## 校验

```bash
npm test
npm run validate
npm run verify
```

这些命令都只需要 Node 20 或更新版本，无外部依赖。`npm run verify` 会跑测试、校验、运行态检查测试、真实通用初始化、真实 Orca 初始化、适配器隔离检查和 dry-run 检查。
