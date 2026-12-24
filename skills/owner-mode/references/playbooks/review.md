# Review

Use after implementation and before acceptance.

## Owner pre-check

Before invoking the checker, the owner checks worker scope, canonical evidence report commit SHA, acceptance ID mapping completeness, and known blocking issues. Return clearly incomplete submissions to the worker without spending checker budget; proceed to the checker only after pre-check passes, then run owner acceptance.

## Independent Checker

- Independent, read-only, context-isolated; reports findings without editing code or design.
- Use [04-checker-brief.md](../../assets/templates/04-checker-brief.md) with base/head commits, design contract, diff, worker report/status, canonical evidence report path, and high-risk boundaries (do not copy command tables).
- Verify version alignment, contract compliance, full acceptance ID mapping (spot-checking high-risk items), failure paths, and command reproducibility.
- Every finding includes severity, location, violated item, reproduction command and output, expected vs actual, and why it blocks; keep only after independently re-running reproduction.

Severity:

- **P0** blocks: security/privacy leak, data loss, crash, broken core path, or mismatched/fabricated artifacts or evidence.
- **P1** blocks: contract violation, unmet acceptance criterion, missing/failing acceptance mapping, worker reporting `PASS` despite known acceptance failure or contract conflict, reproducible defect, or missing critical verification.
- **P2** non-blocking: style, naming, comments, or minor optimization.

Budget: one primary review + one incremental re-review (L3 pre-implementation design review excluded). Rejections return to the original worker; re-reviews return to the original checker. Release reviews inspect only the delta and release artifact, reusing passed slice reviews. Escalate to the human owner if P0/P1 remains after re-review. Do not chase P2.

Exit when no P0/P1 remains and evidence points to the final commit.
