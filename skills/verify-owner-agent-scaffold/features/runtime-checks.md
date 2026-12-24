# Runtime Checks

## Sub-features

- `check-worker-scope.mjs` compares a worker brief scope block with `git diff --name-only`
- Supports repo-relative exact paths, `*`, `**`, and `?` globs
- Checks working tree plus untracked files by default, or two commits with `--head`
- `check-evidence.mjs` resolves the reported commit SHA against `HEAD` or `--head`
- Requires at least one completed command row and rejects unresolved placeholders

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
- Scope patterns cannot be absolute or contain `..`.
- Git paths are kept verbatim: a backslash in a POSIX filename is not treated as a directory separator.
- The evidence report must have `- Commit SHA: <sha>` and a completed row under `## Commands and outputs`.
- Without `--head`, the scope check includes untracked, non-ignored files in the working tree.
