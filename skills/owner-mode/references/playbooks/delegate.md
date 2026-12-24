# Delegate

Use when the design is frozen.

- Default to one worker end to end. Parallelize only when owned paths are disjoint, shared contracts are frozen, and the benefit is clear.
- Use [03-worker-brief.md](../../assets/templates/03-worker-brief.md) for every delegated slice. Fill the machine-readable scope block between `<!-- scope:start -->` and `<!-- scope:end -->` with repo-relative paths or globs.
- Include task, context, owned paths, non-goals, frozen contract, definition of done, required evidence, stop conditions, and report format.
- A worker stops and reports when the contract is ambiguous, conflicts with the codebase, requires a change outside file ownership, or needs a product decision.
- Before accepting the result, run `node skills/owner-mode/scripts/check-worker-scope.mjs --repo <repo> --brief <brief> --base <ref> [--head <ref>]` to compare the brief with `git diff`. Missing evidence is not a pass.

Use **arena** when several approaches need comparison. Give each candidate the same task, constraints, and rubric. Select one base, merge strengths by hand, and record the commit and selection reason.

Use **swarm** when work splits into independent slices or competing implementations. Each worker returns `PASS`, `ISSUES`, or `BLOCKED` with commit SHA, files changed, commands, outputs, evidence, and open risks.

Send bulky exploration, log analysis, or candidate generation to workers. Keep the main context on the goal, contract, decisions, and evidence summary.

Exit when the worker brief is frozen and its owned paths match the slices actually delegated.
