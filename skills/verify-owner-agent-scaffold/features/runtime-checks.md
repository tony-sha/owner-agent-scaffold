# Runtime Checks

## Sub-features

- `check-worker-scope.mjs` compares a worker brief scope block with `git diff --name-only`
- Supports repo-relative exact paths, `*`, `**`, and `?` globs; rejects trailing-slash directories (such as `src/`) with a `src/**` repair hint
- Checks working tree plus untracked files by default, or two commits with `--head`
- `check-evidence.mjs` resolves the reported commit SHA against `HEAD` or `--head`
- Requires a clean working tree by default (excluding the report file itself, overridable with `--allow-dirty`)
- Requires at least one completed command row with exit code `0` (overridable with `--allow-nonzero-exit`) and rejects unresolved placeholders

## How to get to it (user POV)

Run the scripts from an initialized owner workspace or directly from `skills/owner-mode/scripts/` against a project repository.

## Driving it with Node CLI

```bash
node skills/owner-mode/scripts/check-worker-scope.mjs --repo /tmp/project --brief /tmp/worker-brief.md --base main
node skills/owner-mode/scripts/check-evidence.mjs --repo /tmp/project --report /tmp/evidence-report.md
```

`tests/runtime.test.mjs` creates temporary Git repositories and proves both accepted and rejected cases.

## Gotchas

- The worker brief must contain `<!-- scope:start -->` and `<!-- scope:end -->` with at least one repo-relative path.
- Scope patterns cannot be absolute, contain `..`, or end with `/` (use `dir/**` instead).
- Git paths are kept verbatim: a backslash in a POSIX filename is not treated as a directory separator.
- The evidence report must have `- Commit SHA: <sha>` and a completed row with exit code `0` under `## Commands and outputs` (unless `--allow-nonzero-exit`).
- Clean-tree verification excludes the `--report` file itself when it lives untracked inside the target repository, while still rejecting any other dirty or untracked file.
- Without `--head`, the scope check includes untracked, non-ignored files in the working tree.
