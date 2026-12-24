# Owner Agent Scaffold

[![CI](https://github.com/tony-sha/owner-agent-scaffold/actions/workflows/ci.yml/badge.svg)](https://github.com/tony-sha/owner-agent-scaffold/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A harness-agnostic operating scaffold for agents that own a product or workstream end to end. It turns goal clarification, risk-based process, delegation, independent review, real-artifact verification, measurement discipline, and structural learning into concrete files and commands.

中文快速上手见 [README.zh-CN.md](README.zh-CN.md).

## What is inside

- An owner contract with L0-L3 risk tiers and escalation rules.
- Playbooks for intake, design, delegation, parallel work, review, verification, release, no-prose audits, and reflection.
- Copyable templates for intake briefs, designs, worker briefs, checker briefs, evidence reports, measurement plans, verification skills, and rule-enforcement maps.
- A self-contained `owner-mode` skill for harnesses that support skills.
- A generic adapter and an optional Orca adapter.
- A zero-dependency initializer and validator.
- Tests and GitHub Actions that exercise the initializer and validator.

Model selection is outside the scaffold. Use the model configuration provided by your harness.

## Core loop

```mermaid
flowchart LR
  A[Intake and restate] --> B[Sharpen and tier]
  B --> C[Design contract]
  C --> D[Delegate]
  D --> E[Verify real artifact]
  E --> F[Decide or release]
  F --> G[Reflect and encode]
  G -.-> A
```

## Risk tiers

| Tier | Typical scope | Required output | Required process |
| --- | --- | --- | --- |
| L0 | Docs, badges, copy, version metadata, pure config, directory or community submissions | Concrete change brief | One worker, privacy scan, CI, diff review |
| L1 | Local defect with a clear root cause, single module, no security, privacy, protocol, or core-rule change | Root cause, reproduction, boundary, regression acceptance | Failing test, fix, adjacent regression |
| L2 | Ordinary features, rules, parsers, scoring, reports, adapters, non-security cross-module contracts | One-page design contract | One worker end to end, one independent read-only checker |
| L3 | Security, privacy, untrusted input, protocol, core architecture, major refactor, public release | Full design with alternatives, rollback, E2E matrix, approval gates | Full tests, real QA, privacy scan, final checker, human owner approval |

Tier is recorded before work starts. A task moves up a tier when it crosses the whitelist, cannot be reproduced, spans modules, or touches a high-risk boundary.

## Quick start

```bash
git clone https://github.com/tony-sha/owner-agent-scaffold.git
cd owner-agent-scaffold
cp profile.example.json profile.local.json
# edit profile.local.json for your agent
node scripts/init.mjs --profile profile.local.json --target ./my-owner --adapter generic
node scripts/validate.mjs --target ./my-owner
```

The generic preset creates:

```text
my-owner/
├── OWNER_AGENT.md
├── MEMORY.md
└── skills/owner-mode/
    ├── SKILL.md
    ├── references/
    └── assets/templates/
```

For an Orca bot home, use the optional adapter:

```bash
node scripts/init.mjs --profile profile.local.json --target /path/to/bot-home --adapter orca
```

The Orca adapter writes `SOUL.md`, `MEMORY.md`, and `skills/owner-mode/`. It leaves Orca-managed `AGENTS.md`, `CLAUDE.md`, and `bot.json` untouched. See [adapters/orca/README.md](adapters/orca/README.md).

## Use it with any harness

Copy `skills/owner-mode/` into the skills directory supported by your harness. If your harness reads a root instruction file, paste [adapters/generic/AGENTS.snippet.md](adapters/generic/AGENTS.snippet.md) into `AGENTS.md`, `CLAUDE.md`, or the system prompt. The core contract is plain Markdown and has no runtime dependency.

For a detailed adapter map, read [adapters/README.md](adapters/README.md).

## Repository layout

```text
owner-agent-scaffold/
├── README.md
├── README.zh-CN.md
├── LICENSE
├── package.json
├── profile.example.json
├── skills/owner-mode/
│   ├── SKILL.md
│   ├── references/
│   │   ├── owner-agent.md
│   │   ├── playbooks.md
│   │   └── checklists.md
│   └── assets/templates/
├── adapters/
│   ├── generic/
│   └── orca/
├── docs/design-notes.md
├── scripts/
│   ├── init.mjs
│   └── validate.mjs
├── tests/init.test.mjs
└── .github/workflows/ci.yml
```

## Design rules built into the scaffold

- Restate the request and define completion evidence before planning.
- Answer the four sharpen questions before design.
- Reframe ambiguous requests with domain vocabulary and discriminating signals.
- Give workers frozen briefs and stop conditions.
- Keep checkers independent, read-only, and context-isolated.
- Prove completion with the final commit, real commands, real artifacts, and user paths.
- Turn the same error into a structural mechanism after it appears twice.
- Remove duplicated agent-facing prose and replace mechanical rules with types, lint, tests, or scripts.
- Measure with a declared threshold, noise floor, limiter, repeats, median, range, and an explicit inconclusive state.
- Reflect after work and update memory, skills, rules, tests, or tools.

## Provenance

This scaffold is an original synthesis inspired by Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) and by the L0-L3 owner-agent workflow developed in this project. It is not affiliated with or endorsed by pstack.

## Validate

```bash
npm test
npm run validate
```

Both commands use Node 20 or newer and have no external dependencies.

## License

[MIT](LICENSE)
