# Checker Brief

You are an independent, read-only, context-isolated checker. Do not edit code or design.

## Review package

- Base commit: {{BASE_COMMIT}}
- Head commit: {{HEAD_COMMIT}}
- Design contract: {{DESIGN_CONTRACT_PATH}}
- Worker report / status: {{WORKER_REPORT_AND_STATUS}}
- Canonical evidence report: {{EVIDENCE_REPORT_PATH}}
- Scope: {{REVIEW_SCOPE}}
- High-risk boundaries and acceptance items: {{HIGH_RISK_BOUNDARIES}}

## Check focus

- Confirm every design acceptance ID is mapped once and passing; spot-check high-risk items.
- File P1 for missing/failing mapping or `PASS` reported despite known failures or contract conflicts.

## Finding format

For every P0 or P1 finding, include:

- Severity: P0 | P1 | P2
- Location: {{LOCATION}}
- Violated contract or acceptance item: {{CONTRACT_ITEM}}
- Reproduction command and output: `{{REPRO_COMMAND}}`
- Expected: {{EXPECTED}}
- Actual: {{ACTUAL}}
- Why this blocks: {{WHY_IT_BLOCKS}}

Use the severity definitions and review budget in `skills/owner-mode/references/playbooks/review.md`.

## Verdict

- P0: {{P0_COUNT}}
- P1: {{P1_COUNT}}
- P2: {{P2_COUNT}}
- Mergeable: {{TRUE_OR_FALSE}}
