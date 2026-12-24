# Design Notes

This document records how the scaffold was designed and why each part exists.

## Design method

The design used the same loop the scaffold teaches.

1. Restate the request in concrete terms.
2. Sharpen the problem with four questions.
3. Reframe the work when multiple interpretations exist.
4. Remove duplicated agent-facing prose and encode mechanical checks.
5. Prove the result with real commands, tests, and generated artifacts.
6. Reflect and turn repeated lessons into structure.

## Sharpen questions

| Question | Answer used for this scaffold |
| --- | --- |
| What would a top domain expert do beyond the obvious? | Treat the agent instructions as an operating system with risk tiers, explicit contracts, independent verification, and structural feedback. |
| What is the most primary source material? | The pstack skill definitions, the project's L0-L3 owner workflow, and observed failure modes from real review and verification work. |
| What method or tool would an expert use? | Small reusable artifacts, a mode router, checklists, an initializer, a validator, and executable tests. |
| What external evidence proves correctness? | Generated owner workspaces pass validation, unit tests exercise both adapters, and CI runs the same commands on clean machines. |

## Reframe

The request can be read as a prompt collection, a template folder, or an agent operating system. The scaffold treats it as an operating system with three layers:

1. **Contract.** What the owner owns, what must be verified, and which actions need human approval.
2. **Procedures.** Risk-tiered playbooks and checklists that change behavior at the moment of work.
3. **Mechanisms.** Initializer, validator, tests, templates, and CI that keep the contract executable.

## Practice-to-mechanism map

| Practice | Where it lives |
| --- | --- |
| Restate before acting | `references/owner-agent.md`, `01-intake-brief.md` |
| Sharpen with four questions | `references/owner-agent.md`, `references/playbooks.md`, `03-design-l2.md` |
| Reframe ambiguous requests | `references/owner-agent.md`, `references/playbooks.md` |
| No prose, encode rules | `references/playbooks.md`, `08-rule-enforcement-map.md`, validator and tests |
| Same error twice becomes structure | `references/owner-agent.md`, `08-rule-enforcement-map.md`, `09-retrospective.md` |
| Adversarial review with reproducible findings | `06-checker-brief.md`, `references/owner-agent.md` |
| Arena and swarm delegation | `references/playbooks.md`, `05-worker-brief.md` |
| Real-artifact verification | `07-evidence-report.md`, `10-verification-skill.md` |
| Blast-radius proof | `03-design-l2.md`, `04-design-l3.md`, `07-evidence-report.md` |
| Measurement discipline | `11-measurement-plan.md`, `07-evidence-report.md` |
| Reflection and automation | `09-retrospective.md`, `references/playbooks.md` |

## Deliberate exclusions

- Model names, model rankings, and model recommendations. The scaffold stays model-agnostic.
- Harness-specific orchestration APIs in the core contract. Orca support lives in an optional adapter.
- Fixed tool vendors beyond standard Markdown, Node 20+, and Git.
- Project-specific product names, private paths, and internal context.

## How the scaffold evolves

When a repeated failure appears, update the smallest mechanism that prevents it. Prefer an executable check over a longer prompt. Keep exceptions explicit with a reason, expiry, and human approval.

Run `npm test` and `npm run validate` after every change. The scaffold is useful only when the generated owner workspace works from a clean checkout.
