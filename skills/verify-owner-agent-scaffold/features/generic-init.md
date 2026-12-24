# Generic Owner Initialization

## Sub-features

- Personalized `OWNER_AGENT.md`
- Seed `MEMORY.md`
- Self-contained `skills/owner-mode/` with playbooks, templates, and runtime checks
- `--dry-run` and `--force` controls
- Targets with spaces in their path
- Symlink and adapter-mixing refusal

## How to get to it (user POV)

Copy `profile.example.json`, edit the agent details, then run the initializer against a new directory.

## Driving it with Node CLI

```bash
node scripts/init.mjs --profile profile.example.json --target /tmp/generic-owner --adapter generic
node scripts/validate.mjs --target /tmp/generic-owner
```

`npm run verify` runs the same path in an isolated temporary directory and prints the target file list before cleanup.

## Gotchas

- Existing regular files are skipped unless `--force` is passed.
- `--force` refuses symbolic-link components and destinations so writes cannot escape the target.
- A target containing `SOUL.md` is rejected; remove it or use the Orca adapter.
- The target path may contain spaces, and `--date` must be a valid `YYYY-MM-DD` date.
- L0/L1 guidance intentionally uses the task record instead of a Markdown design brief.
