---
name: verify-owner-agent-scaffold
description: Verify the owner-agent-scaffold repository after changes. Use when editing templates, scripts, adapters, or CI, or before publishing a change.
metadata:
  short-description: End-to-end verification for the scaffold repository
---

# Verify Owner Agent Scaffold

This skill drives the scaffold repository through its real entry points. The product is a zero-dependency Node CLI plus Markdown assets, so there is no long-running server.

## Launch

Run from the repository root on Node 20 or newer:

```bash
npm run verify
```

It runs unit and runtime-check tests, scaffold validation, real generic and Orca initialization in temporary directories, adapter isolation checks, target validation, and dry-run. It prints the target file lists before cleanup. The command is ready when it prints `Verification passed`.

For a focused manual probe:

```bash
node scripts/init.mjs --profile profile.example.json --target /tmp/owner-agent-demo --adapter generic
node scripts/validate.mjs --target /tmp/owner-agent-demo
```

## Doctor

Run these read-only checks first when anything looks wrong:

```bash
node --version
git status --short
npm run validate
```

Confirm Node is 20 or newer, the working tree contains only intended changes, and scaffold validation passes.

## Drive

Use `npm run verify` as the primary proof. For a focused change, run the matching feature path in [features/README.md](features/README.md). For runtime scripts, `npm test` exercises positive and negative cases against temporary Git repositories.

## Evidence

Save stdout and stderr from `npm run verify`. Its output includes the target file lists, target validation counts, adapter isolation results, and dry-run result. For a manual probe, save the validation output and file list before cleanup. Record the commit SHA and, for CI evidence, the GitHub Actions run URL.

## Cleanup

`scripts/verify.mjs` creates one temporary workspace and removes it in a `finally` block. Manual probes must remove only the temporary directories they created. Keep logs and other evidence outside the cleaned directory.

## Helpers

- `scripts/verify.mjs` is the end-to-end verifier.
- `scripts/init.mjs` initializes generic and Orca owner workspaces.
- `scripts/validate.mjs` validates the scaffold or an initialized target.
- `skills/owner-mode/scripts/check-worker-scope.mjs` compares a worker brief with `git diff`.
- `skills/owner-mode/scripts/check-evidence.mjs` checks evidence commit provenance and command rows.
- `npm test` runs the Node test suite.

## Feature map

Read [features/README.md](features/README.md) for the maintained feature index and proof paths.
