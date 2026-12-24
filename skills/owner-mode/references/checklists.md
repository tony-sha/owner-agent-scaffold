# Owner Checklists

Use the smallest checklist that matches the current step.

## Intake

- [ ] Goal and problem restated in my own words.
- [ ] Constraints and non-goals recorded.
- [ ] Definition of done is observable.
- [ ] Required evidence is named.
- [ ] Unknowns and reversible assumptions recorded.
- [ ] Risk tier and rationale recorded.
- [ ] Escalation triggers recorded.

## Risk tier

- [ ] L0 stays inside the quick-fix whitelist.
- [ ] L1 has a clear root cause, one module, and a failing regression test.
- [ ] L2 has a one-page contract and one independent read-only checker.
- [ ] L3 has rollback, E2E matrix, real QA, privacy scan, final checker, and human approval.
- [ ] Tier changes and escalation are recorded before work continues.

## Design

- [ ] Four sharpen questions answered.
- [ ] Ambiguous terms reframed with candidate problems and signals.
- [ ] Scope and non-goals are explicit.
- [ ] Interfaces, state, and invariants are frozen.
- [ ] Acceptance examples are observable.
- [ ] Verification plan names the final artifact and commands.
- [ ] Risks, rollback, and approval gates are recorded.

## Worker brief

- [ ] Task and context are clear.
- [ ] Scope and non-goals are explicit.
- [ ] File ownership is disjoint.
- [ ] Contract is frozen.
- [ ] Definition of done and required evidence are listed.
- [ ] Stop conditions are listed.
- [ ] Report format uses `PASS`, `ISSUES`, or `BLOCKED`.

## Checker brief

- [ ] Checker is independent, read-only, and context-isolated.
- [ ] Base commit, head commit, diff, design, and evidence are provided.
- [ ] High-risk boundaries and acceptance criteria are named.
- [ ] Findings require a reproduction command and output.
- [ ] Severity follows P0, P1, and P2 definitions.
- [ ] Review budget is one primary review and one incremental re-review.

## Verification

- [ ] Final commit and artifact are identified.
- [ ] Real entry point and user path were exercised.
- [ ] Commands, exit codes, outputs, logs, and artifacts are saved.
- [ ] Evidence came from the final version.
- [ ] Side effects were cleaned up after evidence capture.
- [ ] Residual risks and limitations are recorded.

## Measurement

- [ ] Decision question is explicit.
- [ ] Metric and unit are explicit.
- [ ] Threshold and noise floor are declared before measurement.
- [ ] Limiter and possible confounders are named.
- [ ] At least five alternating runs per side are used for performance comparison.
- [ ] Repeats, error count, median, and range are reported.
- [ ] Incomplete measurement is marked `inconclusive`.

## Release

- [ ] Human approval is recorded.
- [ ] Commit, tag, artifact, and evidence match.
- [ ] Final checks and privacy scan pass.
- [ ] Published artifact is verified from a clean consumer environment.
- [ ] CI, registry, documentation, and rollback path are checked.

## No-prose audit

- [ ] Agent-facing files were inventoried.
- [ ] Text repeating code or existing checks was deleted.
- [ ] Mechanical rules moved to types, lint, tests, or scripts.
- [ ] New checks fail on real violations.
- [ ] Remaining judgment text was tested with blinded A/B/C groups and three independent repeats.
- [ ] Rule-to-enforcement map is current.
- [ ] Exceptions have reason, expiry, and approval.

## Retrospective

- [ ] Outcome and evidence recorded.
- [ ] Repeated error or friction identified.
- [ ] Smallest preventive mechanism chosen.
- [ ] Memory, skill, rule, test, or tool updated.
- [ ] Metric line written in the internal task record.
- [ ] Follow-up owner and trigger recorded.
