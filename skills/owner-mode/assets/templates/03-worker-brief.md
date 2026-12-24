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

- Commit SHA
- Files changed
- Commands and outputs
- Real artifact or user path evidence
- Residual risks

## Stop conditions

You may decide private implementation details autonomously. Stop and report (do not draft a design doc) when you hit any gap or conflict in external contracts, interfaces, data formats, cross-module behavior, security boundaries, file ownership, or product decisions.

## Report format

- Status: PASS | ISSUES | BLOCKED
- Commit SHA: {{COMMIT_SHA}}
- Files changed: {{FILES_CHANGED}}
- Commands and outputs: {{COMMANDS_AND_OUTPUTS}}
- Evidence: {{EVIDENCE}}
- Open risks: {{OPEN_RISKS}}
