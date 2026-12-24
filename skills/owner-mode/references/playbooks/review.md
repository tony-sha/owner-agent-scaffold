# Review

Use after implementation and before acceptance.

- The checker is independent, read-only, and context-isolated. It reports findings and does not edit code or design.
- Use [04-checker-brief.md](../../assets/templates/04-checker-brief.md). Give the checker the base commit, head commit, design contract, diff, worker evidence, and high-risk boundaries.
- The checker verifies that commit, artifact, and evidence share one version, the implementation matches the contract and acceptance criteria, high-risk failure paths are covered, and claimed commands are reproducible.
- Every finding includes severity, location, violated contract or acceptance item, reproduction command and output, expected behavior, actual behavior, and why it blocks. Keep a finding only after independently re-running its reproduction.

Severity:

- **P0** blocks delivery: security or privacy leakage, data loss, crash, broken core path, or mismatched or fabricated artifacts and evidence.
- **P1** blocks delivery: contract violation, unmet acceptance criterion, reproducible defect, or missing critical verification.
- **P2** does not block delivery: style, naming, comments, or non-blocking optimization.

Allow one primary review and one incremental re-review. An L3 pre-implementation read-only design review does not count against this budget. Rejections return to the original worker, and incremental re-reviews return to the original checker. Release reviews inspect only the current delta and release artifact while reusing already-passed slice reviews. If P0 or P1 remains after the incremental re-review, stop and escalate to the human owner. Do not chase P2.

Exit when no P0 or P1 remains and the review evidence points to the final commit.
