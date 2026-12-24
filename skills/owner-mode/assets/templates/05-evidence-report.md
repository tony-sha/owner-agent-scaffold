# Evidence Report

Canonical report stored in the internal task workspace (never committed to code diffs or public PRs).

## Identity

- Commit SHA: {{COMMIT_SHA}}
- Artifact: {{ARTIFACT}}
- Environment: {{ENVIRONMENT}}

## Acceptance mapping

Map each design acceptance ID once (`PASS` requires all passing; keep full outputs in `Commands and outputs`).

| ID | Test or command | Observed result |
| --- | --- | --- |
| A1 | {{TEST_OR_COMMAND_1}} | {{OBSERVED_RESULT_1}} |
| A2 | {{TEST_OR_COMMAND_2}} | {{OBSERVED_RESULT_2}} |

## Commands and outputs

| Command | Exit code | Observed output |
| --- | --- | --- |
| `{{COMMAND_1}}` | {{EXIT_1}} | {{OUTPUT_1}} |
| `{{COMMAND_2}}` | {{EXIT_2}} | {{OUTPUT_2}} |

## Real user path

{{REAL_USER_PATH}}

## Measurements

- Decision question: {{DECISION_QUESTION}}
- Threshold: {{THRESHOLD}}
- Noise floor: {{NOISE_FLOOR}}
- Limiter: {{LIMITER}}
- Confounders: {{CONFOUNDERS}}
- Repeats and order: {{REPEATS_AND_ORDER}}
- Median and range: {{MEDIAN_AND_RANGE}}
- Conclusion: supported | rejected | inconclusive

## Limitations and residual risks

{{LIMITATIONS_AND_RESIDUAL_RISKS}}

## Verdict

`PASS | ISSUES | BLOCKED` (must match worker report before owner acceptance): {{VERDICT}}
