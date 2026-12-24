# Verification Feature Map

Use this index to pick the smallest proof that covers a change.

| Feature | Feature file | Primary proof |
| --- | --- | --- |
| Generic owner initialization | [generic-init.md](generic-init.md) | `npm run verify` prints target files and validates the target |
| Orca bot-home adapter | [orca-adapter.md](orca-adapter.md) | `npm run verify` checks managed-file isolation and target validation |
| Scaffold and target validation | [validation.md](validation.md) | `npm run validate` and `scripts/validate.mjs --target` |
| Worker scope and evidence runtime checks | [runtime-checks.md](runtime-checks.md) | `npm test` with temporary Git repositories |
