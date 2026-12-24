# Reflect and Encode

Use when agent-facing text grows, memory drifts, or the same error repeats.

## No-prose audit

1. Inventory `AGENTS.md`, `CLAUDE.md`, rules, skills, and specs.
2. Delete prose that repeats code or existing checks. Keep one source of truth.
3. Prefer architecture, types, lint, CI, and behavior tests. Update documentation last.
4. Prove each new check fails on a real violation and passes after the fix.
5. For judgment-heavy guidance, run blinded A/B/C groups with three independent repeats and remove text that shows no value. If the ablation cannot run, record it as a gap.
6. Update [06-rule-enforcement-map.md](../../assets/templates/06-rule-enforcement-map.md). Exceptions need a reason, expiry date, and human approval.

## Retrospective and memory hygiene

- Record the outcome and evidence, the repeated pattern, the root cause, the smallest preventive mechanism, and the durable update. Use [07-retrospective.md](../../assets/templates/07-retrospective.md) when the lesson should persist.
- Route lasting lessons to existing skills or workspace config; request approval before editing shared agent config and never edit plugin cache directly.
- When automating repeated habits, inspect only the current workspace transcripts and confirm patterns across multiple slices before encoding them into a skill or script.
- Periodically review and prune `MEMORY.md` so stale facts are removed and surviving rules stay crisp.
- Every two weeks, run a harness-agnostic cadence review over internal `[METRIC]` records and task start/close timestamps—checking low-tier misses (L0/L1 escapes), real P0/P1 hit rate, duration by tier, repeated friction, and stale memory—to turn recurring issues into structural checks.

Exit when the lesson has a durable home and the next task can reuse it.
