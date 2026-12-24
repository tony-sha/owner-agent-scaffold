# Owner Playbooks

Choose the smallest playbook that satisfies the task. Load only the section needed for the current step.

## Intake

Use when a new request arrives.

1. Restate the goal, problem, constraints, and non-goals in your own words.
2. Identify the primary source material and the artifacts that will prove completion.
3. List unknowns and reversible assumptions.
4. Classify the task as L0, L1, L2, or L3 and record the rationale.
5. Choose the playbook and create an intake brief from [01-intake-brief.md](../assets/templates/01-intake-brief.md).

Exit when the goal, definition of done, required evidence, tier, and unknowns are explicit.

## Design

Before design, answer the four sharpen questions:

1. What would a top domain expert do beyond the obvious?
2. What is the most primary source material available?
3. What method or tool would an expert use?
4. What external evidence proves the result is correct?

If the request can map to multiple problems, list two or three candidates and the signals that distinguish them. Name the domain vocabulary, borrow from adjacent fields where useful, state where the analogy breaks, and rewrite the request before committing to a design.

### L0 change brief

Record the exact files, change, acceptance check, and privacy or distribution impact. Keep it short.

### L1 local defect design

Use [02-design-l1.md](../assets/templates/02-design-l1.md).

Record the root cause, reproduction command or user path, observed and expected behavior, scope, boundary cases, failing test, passing test, and adjacent regression.

Exit when the failure is reproducible and the regression test will fail before the fix.

### L2 standard change design

Use [03-design-l2.md](../assets/templates/03-design-l2.md).

Record the goal, scope, non-goals, sharpen answers, behavior contract, interfaces and state, invariants, acceptance examples, verification plan, risks, and rollback.

Exit when a worker can implement the change without making product or contract decisions.

### L3 high-risk design

Use [04-design-l3.md](../assets/templates/04-design-l3.md).

Add alternatives and tradeoffs, architecture and data contracts, security and privacy analysis, untrusted-input boundaries, rollback plan, E2E matrix, metrics, and human approval gates.

Use a read-only design checker before implementation when the problem has multiple valid solutions, a migration, an irreversible step, a security or protocol boundary, or verification is hard.

Exit when the rollback path, E2E matrix, acceptance criteria, and approval gates are explicit.

## Delegate

Use when the design is frozen.

Default to one worker end to end. Split work only when file ownership is disjoint, shared contracts are frozen, and parallel work gives a clear benefit.

Use [05-worker-brief.md](../assets/templates/05-worker-brief.md) for every worker.

The brief includes the task, context, scope, non-goals, file ownership, frozen contract, definition of done, required evidence, stop conditions, and report format.

A worker stops and reports when the contract is ambiguous, conflicts with the codebase, requires a change outside file ownership, or needs a product decision.

### Arena

Use arena when several approaches need comparison. Give each candidate the same task, constraints, and rubric. Compare candidates against the rubric, select one base, and merge strengths by hand. Record the commit SHA and the reason for the selection.

### Swarm

Use swarm when work can be split into independent slices or raced. Give each worker a disjoint slice or a competing implementation. Each worker returns `PASS`, `ISSUES`, or `BLOCKED` with a commit SHA, files changed, commands, outputs, evidence, and open risks.

Missing evidence is not a pass. A worker who is blocked reports the missing decision or resource.

### Context discipline

Send bulky exploration, log analysis, or candidate generation to workers. Keep the main context on the goal, contract, decisions, and evidence summary.

## Review

Use after implementation and before acceptance.

The checker is independent, read-only, and context-isolated. Use [06-checker-brief.md](../assets/templates/06-checker-brief.md).

Give the checker the base commit, head commit, design contract, diff, worker evidence, and the high-risk boundaries to inspect.

The checker verifies the same version, the contract, acceptance criteria, failure paths, and evidence provenance. Findings must include a reproduction command and output. Style preferences and speculative future risks stay out of the blocking report.

Allow one primary review and one incremental re-review. P0 and P1 block. P2 does not block. If P0 or P1 remains after the re-review, escalate to the human owner.

## Verify

Use before acceptance or release.

Use [07-evidence-report.md](../assets/templates/07-evidence-report.md) and, for recurring product paths, [10-verification-skill.md](../assets/templates/10-verification-skill.md).

1. Identify the final commit and artifact.
2. Run the real entry point and user path.
3. Save commands, exit codes, outputs, screenshots, logs, and artifacts.
4. Clean up side effects after evidence is saved.
5. Check that the evidence came from the final version.

Use **prove-it-works** for every claim. Compile-only results, self-report, and stale caches are insufficient.

Use **blast-radius** for high-risk changes. Name one or two facts the change's safety depends on, run real code to prove them, and state the evidence strength.

For a project with recurring user paths, create `verify-<app>` with Launch, Doctor, Drive, Evidence, Cleanup, Helpers, and a feature map. Run the generated skill end to end once.

### Measure

Use [11-measurement-plan.md](../assets/templates/11-measurement-plan.md) before benchmarking.

Declare the decision question, metric, threshold, noise floor, limiter, possible confounders, repeats, and run order. Compare performance with at least five alternating runs per side. Confirm the work occurs inside the timed interval.

Report error count, repeats, median, range, and limitations. Mark the conclusion `inconclusive` when the limiter is missing or the measurement is incomplete.

## Release

Use for public or irreversible delivery.

1. Confirm human approval.
2. Confirm the commit, tag, artifact, and evidence refer to the same version.
3. Run the final checks and privacy scan.
4. Publish or release through the approved channel.
5. Verify the published artifact from a clean consumer environment.
6. Check CI, registry, documentation, and rollback path.
7. Record the outcome and any post-release checks.

Exit when a consumer can obtain and use the published artifact and the evidence matches the published version.

## No-prose audit

Use when agent-facing instructions grow or the same rule keeps repeating.

1. Inventory `AGENTS.md`, `CLAUDE.md`, rules, skills, and specs.
2. Delete text that repeats code or existing checks.
3. Convert mechanical rules into types, lint, tests, or scripts.
4. Prove each new check fails on a real violation.
5. For judgment-heavy text, run blinded A/B/C groups with three independent repeats and remove text that shows no value.
6. Update the rule-to-enforcement map from [08-rule-enforcement-map.md](../assets/templates/08-rule-enforcement-map.md).

Exceptions need a reason, expiry date, and human approval.

## Reflect and automate

Use after completion or repeated friction.

1. Record the outcome and evidence.
2. Identify what repeated and why.
3. Add the smallest mechanism that prevents repetition.
4. Update memory, a skill, a rule, a test, or a tool.
5. Use [09-retrospective.md](../assets/templates/09-retrospective.md) when the lesson should persist.

If a non-trivial procedure repeats, create a script or project-local skill. Request approval before editing shared agent configuration.

Exit when the lesson has a durable home and the next task can reuse it.
