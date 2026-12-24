# Delegate

Use when delegating a read-only, fact-only triage brief (before tiering) or an implementation slice after the design is frozen.

- Default to one worker end to end. Parallelize only when owned paths are disjoint, shared contracts are frozen, and the benefit is clear.
- Use [03-worker-brief.md](../../assets/templates/03-worker-brief.md) for every delegated slice. Fill the machine-readable scope block between `<!-- scope:start -->` and `<!-- scope:end -->` with repo-relative paths or globs.
- Include task, context, owned paths, non-goals, frozen contract, definition of done, required evidence, stop conditions, and report format.
- Workers decide private implementation details autonomously and follow the stop conditions and `PASS`/`ISSUES`/`BLOCKED` rules in [03-worker-brief.md](../../assets/templates/03-worker-brief.md) without drafting design docs.
- Keep one canonical [05-evidence-report.md](../../assets/templates/05-evidence-report.md) per L2/L3 or durable-evidence task in the internal task workspace (never in code diffs or public PRs); worker updates it to the final commit and reports only its path and acceptance summary.
- Before accepting, run `node skills/owner-mode/scripts/check-worker-scope.mjs --repo <repo> --brief <brief> --base <ref> [--head <ref>]`. Missing evidence is not a pass.

**Read-only triage brief** (unclear root cause or blast radius): no edits; report only observable facts (logs, repro path, affected surface) with no solution or final verdict. `PASS` = facts, evidence, and unknowns delivered (open product questions alone are not `ISSUES`). After owner confirms facts and sets the tier, the same worker may implement.

**Arena** (compare approaches): give candidates the same task, constraints, and rubric; pick one base, merge strengths by hand, record commit and selection reason.

**Swarm** (disjoint slices or competing runs): return `PASS`, `ISSUES`, or `BLOCKED` with commit SHA, files changed, acceptance summary, canonical evidence report path, blocking issues, and residual risks.

Send bulky exploration, log analysis, or candidate generation to workers. Keep the main context on the goal, contract, decisions, and evidence summary.

Exit when the worker brief is frozen and its owned paths match the slices actually delegated.
