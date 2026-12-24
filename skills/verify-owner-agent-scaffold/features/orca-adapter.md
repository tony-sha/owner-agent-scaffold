# Orca Bot-Home Adapter

## Sub-features

- Writes `SOUL.md`
- Writes `MEMORY.md`
- Installs `skills/owner-mode/` including runtime checks
- Leaves `AGENTS.md`, `CLAUDE.md`, and `bot.json` untouched
- Refuses mixed generic/Orca entrypoints and symlink destinations

## How to get to it (user POV)

Run the initializer against an Orca bot home with `--adapter orca`.

## Driving it with Node CLI

```bash
node scripts/init.mjs --profile profile.example.json --target /tmp/orca-bot-home --adapter orca
node scripts/validate.mjs --target /tmp/orca-bot-home
```

`scripts/verify.mjs` seeds sentinel Orca-managed files, checks they are unchanged, prints the target files, and validates the target.

## Gotchas

- Orca owns `AGENTS.md`, `CLAUDE.md`, and `bot.json`. The adapter never writes them.
- `--force` can overwrite regular scaffold-owned files such as `SOUL.md` and `MEMORY.md`. It never follows symbolic links.
- A target containing `OWNER_AGENT.md` is rejected; remove it or use the generic adapter.
- The generated `SOUL.md` must contain no unresolved placeholder tokens.
