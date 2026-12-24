# Worker Brief

## Task

{{TASK}}

## Context

{{CONTEXT}}

## Scope and non-goals

- Scope: {{SCOPE}}
- Non-goals: {{NON_GOALS}}

## File ownership

Owned repo-relative paths or globs, one per line (`*` and `**` are supported):

<!-- scope:start -->
- `{{OWNED_PATH}}`
<!-- scope:end -->

Do not modify: {{UNOWNED_FILES}}

## Frozen contract

{{FROZEN_CONTRACT}}

## Definition of done

- {{DONE_CRITERION}}

## Required evidence

- Commit SHA, files changed, acceptance summary for all IDs, and canonical `05-evidence-report.md` path in the internal task workspace (updated on rework; never committed to code diff or public PRs; do not duplicate command tables here).

## Stop conditions

Decide private implementation details autonomously. Stop and report (do not draft a design doc) on any gap or conflict in external contracts, interfaces, data formats, cross-module behavior, security boundaries, file ownership, or product decisions.

## Report format

- Status: PASS | ISSUES | BLOCKED
- Commit SHA: {{COMMIT_SHA}}
- Files changed: {{FILES_CHANGED}}
- Acceptance summary: {{ACCEPTANCE_SUMMARY}}
- Canonical evidence report: {{EVIDENCE_REPORT_PATH}}
- Blocking issues / decisions needed: {{BLOCKING_ISSUES}}
- Residual risks (non-blocking): {{RESIDUAL_RISKS}}

Status rules: `PASS` = all acceptance IDs have passing evidence and zero known contract ambiguity, scope conflict, or unmet acceptance items (non-blocking residual risks allowed; for read-only triage, `PASS` means facts, evidence, and unknowns are delivered, and open product questions alone are not `ISSUES`). `ISSUES` = known ambiguity, unmet acceptance item, or owner decision needed. `BLOCKED` = missing permissions, dependencies, or required decision stops work.
