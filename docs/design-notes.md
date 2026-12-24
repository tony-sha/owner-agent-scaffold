# Design Notes

This document records how the scaffold was designed and why each part exists.

## Design method

The first pass produced a working scaffold. The second pass reworked it with the pstack loop: restate, sharpen, reframe, no-prose, interrogate, verification skill, and reflection. [process-audit.md](process-audit.md) records the concrete changes and evidence.

1. Restate the request in concrete terms.
2. Sharpen the problem with four questions.
3. Reframe the work when multiple interpretations exist.
4. Apply the laziness protocol and remove duplicated agent-facing prose.
5. Split long procedures into small files loaded on demand.
6. Encode runtime contracts in scripts and prove them with real commands.

## Sharpen questions

| Question | Answer used for this scaffold |
| --- | --- |
| What would a top domain expert do beyond the obvious? | Treat the agent instructions as a small operating contract with risk tiers, on-demand playbooks, runtime enforcement, and independent verification. |
| What is the most primary source material? | The pstack skill definitions, the project's L0-L3 workflow, and failure modes observed in real reviews and verification work. |
| What method or tool would an expert use? | Progressive disclosure, laziness, executable checks, independent adversarial review, and a project-local verification skill. |
| What external evidence proves correctness? | Clean-checkout tests, generated workspaces, runtime negative cases, and CI on Node 20 and 22. |

## Reframe

The request can be read as a prompt collection, a template folder, or an agent operating system. The scaffold treats it as an operating system with four layers:

1. **Contract.** A short list of red lines, risk tiers, and a mode router.
2. **Procedures.** Seven small playbooks loaded only for the current step.
3. **Artifacts.** Nine concise templates used only when the work produces that artifact.
4. **Mechanisms.** Initializer, validator, runtime checks, tests, verification skill, and CI.

## Practice-to-mechanism map

| Practice | Where it lives |
| --- | --- |
| Restate before acting | `references/owner-agent.md`, `references/playbooks/intake.md` |
| Sharpen with four questions | `references/playbooks/intake.md`, `references/playbooks/design.md` |
| Reframe ambiguous requests | `references/playbooks/intake.md` |
| Laziness and prototype first | `references/owner-agent.md`, `references/playbooks/design.md` |
| Progressive disclosure | `SKILL.md`, the mode router, and seven playbook files |
| No prose, encode rules | `references/playbooks/reflect.md`, `assets/templates/06-rule-enforcement-map.md`, validator and tests |
| Same error twice becomes structure | `references/playbooks/reflect.md`, `assets/templates/07-retrospective.md` |
| Adversarial review with reproducible findings | `references/playbooks/review.md`, `assets/templates/04-checker-brief.md` |
| Arena and swarm delegation | `references/playbooks/delegate.md`, `assets/templates/03-worker-brief.md` |
| Real-artifact verification | `references/playbooks/verify.md`, `assets/templates/05-evidence-report.md`, `assets/templates/08-verification-skill.md` |
| Runtime enforcement | `skills/owner-mode/scripts/check-worker-scope.mjs`, `skills/owner-mode/scripts/check-evidence.mjs` |
| Blast-radius proof | `references/playbooks/verify.md`, `assets/templates/01-design-l2.md`, `assets/templates/02-design-l3.md` |
| Measurement discipline | `references/playbooks/verify.md`, `assets/templates/09-measurement-plan.md` |
| Reflection and automation | `references/playbooks/reflect.md`, `assets/templates/07-retrospective.md` |

## Deliberate design choices

- L0 and L1 do not require a Markdown design brief. The task record, failing test, git diff, and real command output carry the contract.
- The contract is short and routes to small playbooks. Agents do not load all procedures at once.
- Templates exist only for durable L2/L3 designs, delegated briefs, review, evidence, measurement, verification skills, enforcement maps, and retrospectives.
- Worker scope and evidence provenance have runtime scripts instead of relying on prose alone.
- Target validation derives the expected skill files from the source skill directory, so adding a playbook or template does not require updating a second static list.
- Repository validation uses Git-visible file discovery when available so ignored local demo workspaces do not become scaffold inputs. Target validation rejects symlink directories and malformed frontmatter.
- Model selection stays with the harness. The scaffold contains no model names or recommendations.

## Deliberate exclusions

- Harness-specific orchestration APIs in the core contract. Orca support lives in an optional adapter.
- Fixed tool vendors beyond standard Markdown, Node 20+, Git, and a shell.
- Project-specific product names, private paths, and internal context.

## How the scaffold evolves

When a repeated failure appears, update the smallest mechanism that prevents it. Prefer an executable check over a longer prompt. Keep exceptions explicit with a reason, expiry, and human approval.

Run `npm run verify` after every change. The scaffold is useful only when the generated owner workspace and its runtime checks work from a clean checkout.
