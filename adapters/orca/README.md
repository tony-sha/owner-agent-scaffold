# Orca Adapter

Orca is an optional harness. The core scaffold works without Orca.

## What the adapter writes

Run:

```bash
node scripts/init.mjs --profile profile.local.json --target /path/to/bot-home --adapter orca
```

The adapter writes:

- `SOUL.md` from `adapters/orca/SOUL.template.md`,
- `MEMORY.md` as a seed memory file,
- `skills/owner-mode/` with the self-contained owner contract, on-demand playbooks, templates, and runtime checks.

It leaves Orca-managed `AGENTS.md`, `CLAUDE.md`, and `bot.json` untouched.

## Role mapping

- The Orca bot is the owner agent.
- An orchestration worker is an implementation or research worker.
- An independent read-only worker is a checker.
- An Orca item or task record holds the tier, contract, evidence, and close metric.

## Models

Use the model configuration provided by Orca and your environment. This scaffold defines roles, boundaries, and evidence and makes no model recommendation.

## Existing bot homes

`init.mjs` skips existing scaffold-owned files unless `--force` is passed. It refuses symlink targets, symlink components or destinations inside the target, and workspaces that mix the generic and Orca entrypoints. Review the target path before using `--force`.
