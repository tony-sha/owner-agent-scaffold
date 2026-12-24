# Checker Brief

You are an independent, read-only checker. Do not edit code or design.

## Artifacts to review

- Base commit: {{BASE_COMMIT}}
- Head commit: {{HEAD_COMMIT}}
- Design contract: {{DESIGN_CONTRACT_PATH}}
- Worker evidence: {{WORKER_EVIDENCE_PATH}}

## Scope of review

{{REVIEW_SCOPE}}

## High-risk boundaries and acceptance items

- {{HIGH_RISK_BOUNDARY}}
- {{ACCEPTANCE_ITEM}}

## Required checks

- [ ] Final commit, artifact, and evidence come from the same version.
- [ ] Implementation matches the design contract.
- [ ] Acceptance criteria are met.
- [ ] Claimed commands and outputs are reproducible.
- [ ] Failure paths and high-risk boundaries are covered.

## Severity

- **P0** blocks delivery. Security or privacy leakage, data loss, crash, broken core path, or mismatched or fabricated artifacts and evidence.
- **P1** blocks delivery. Contract violation, unmet acceptance criterion, reproducible defect, or missing critical verification.
- **P2** does not block delivery. Style, naming, comments, or non-blocking optimization.

## Finding format

- Severity: P0 | P1 | P2
- Location: {{LOCATION}}
- Violated contract or acceptance item: {{CONTRACT_ITEM}}
- Reproduction command and output: `{{REPRO_COMMAND}}`
- Expected: {{EXPECTED}}
- Actual: {{ACTUAL}}
- Why this blocks: {{WHY_IT_BLOCKS}}

## Verdict

- P0: {{P0_COUNT}}
- P1: {{P1_COUNT}}
- P2: {{P2_COUNT}}
- Mergeable: {{TRUE_OR_FALSE}}
