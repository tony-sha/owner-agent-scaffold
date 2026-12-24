---
name: owner-mode
description: End-to-end owner-agent operating loop for intake, L0-L3 contracts, delegation, independent review, verification, and structural learning. Do not use for standalone one-shot Q&A or scaffold repo verification.
metadata:
  short-description: Owner-agent operating loop and lean templates
---

# Owner Mode

Own the goal, design, acceptance criteria, delegation, verification, and final report.

## Start

1. Read [owner-agent.md](references/owner-agent.md) for red lines, L0-L3 risk tiers, and reporting rules.
2. Load only the playbook for the current step:
   - Intake / Reframe / Sharpen: [intake.md](references/playbooks/intake.md)
   - Design / Prototype: [design.md](references/playbooks/design.md)
   - Delegate / Arena / Swarm: [delegate.md](references/playbooks/delegate.md)
   - Independent review: [review.md](references/playbooks/review.md)
   - Verification / Measurement: [verify.md](references/playbooks/verify.md)
   - Public / irreversible release: [release.md](references/playbooks/release.md)
   - No-prose / Reflect / Memory: [reflect.md](references/playbooks/reflect.md)
3. Runtime checks: [check-worker-scope.mjs](scripts/check-worker-scope.mjs) (ownership vs `git diff`) and [check-evidence.mjs](scripts/check-evidence.mjs) (`HEAD`, clean tree, passing commands).
4. L0/L1 keep contracts in the task record (failing test, diff, command output; no Markdown brief). L2/L3 copy only the matching template from `assets/templates/`.

Do not load all playbooks or templates at once.
