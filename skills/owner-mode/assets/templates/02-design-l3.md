# L3 High-Risk Design

## Goal, non-goals, and constraints

- Goal: {{GOAL}}
- Non-goals: {{NON_GOALS}}
- Constraints: {{CONSTRAINTS}}

## Alternatives and tradeoffs (when applicable)

| Option | Benefits | Costs | Risks | Decision |
| --- | --- | --- | --- | --- |
| {{OPTION_A}} | {{BENEFITS_A}} | {{COSTS_A}} | {{RISKS_A}} | {{DECISION_A}} |
| {{OPTION_B}} | {{BENEFITS_B}} | {{COSTS_B}} | {{RISKS_B}} | {{DECISION_B}} |

## Architecture and contracts

{{ARCHITECTURE_AND_CONTRACTS}}

## Security, privacy, and untrusted input

{{SECURITY_PRIVACY_AND_UNTRUSTED_INPUT}}

## Rollback plan

{{ROLLBACK_PLAN}}

## E2E matrix

| Scenario | Entry point | Expected result | Evidence |
| --- | --- | --- | --- |
| {{SCENARIO_1}} | {{ENTRY_POINT_1}} | {{EXPECTED_1}} | {{EVIDENCE_1}} |
| {{SCENARIO_2}} | {{ENTRY_POINT_2}} | {{EXPECTED_2}} | {{EVIDENCE_2}} |

## Acceptance and metrics (metrics optional when not applicable)

- Acceptance (use stable IDs `A1`, `A2`, ... for observable external behavior, mapped 1-to-1 in `05-evidence-report.md`): {{ACCEPTANCE}}
- Metrics (optional): {{METRICS}}
- Threshold and noise floor (optional): {{THRESHOLD_AND_NOISE_FLOOR}}

## Approval gates

- [ ] Human owner approved design or direction.
- [ ] Human owner approved public release or irreversible action.
- [ ] Final read-only checker reported P0=0 and P1=0.
