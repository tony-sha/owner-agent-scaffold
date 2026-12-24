# Process Audit

This document records how the scaffold was reworked with the pstack practices. The first pass produced a working repository and ran tests, but it did not fully apply the practices to the design process: it kept a heavy natural-language surface, did not run an independent adversarial review, and left runtime contracts as prose. A second pass applied restate, sharpen, reframe, no-prose, interrogate, a project-local verification skill, and reflection, then reworked the repository from the findings.

## Intent restatement

Build a public, harness-agnostic scaffold that future owner agents can install and use. It should combine pstack's operating habits with the L0-L3 owner workflow, keep model choice with the harness, avoid Orca lock-in, and prove that an initialized owner workspace works from a clean checkout.

## Sharpen

1. **What would a top professional do beyond the request?** Treat the scaffold as a small operating system with progressive disclosure, executable runtime checks, and an independent adversary trying to break it.
2. **What is the rawest material to start from?** The actual pstack skill definitions, the scaffold's own files, real CLI output, and temporary Git repositories.
3. **What methods and tools would they use?** Restate, compare framings, apply the laziness protocol, audit prose against checks, split procedures by mode, and run a read-only adversarial review.
4. **What outside the agent and the user proves correctness?** A clean-checkout run of `npm test`, `npm run validate`, and `npm run verify`, plus GitHub Actions on Node 20 and Node 22.

## Reframe

The request could describe three different problems:

| Candidate problem | Sign that distinguishes it | Fit |
| --- | --- | --- |
| Prompt collection | Standalone prompts with no installation or verification path | Weak |
| Template library | Files to copy, with no contract or enforcement | Partial |
| Agent operating system | Compact contract, on-demand procedures, runtime mechanisms, adapters, and proof of use | Chosen |

The chosen framing treats the scaffold as an operating system. It borrows terms from reliability engineering, performance measurement, and verification engineering. The analogies stop at product judgment, which stays with the human owner.

| Term | What it names here |
| --- | --- |
| [Operating contract](../skills/owner-mode/references/owner-agent.md) | Red lines, risk tiers, escalation, and the mode router |
| [On-demand playbooks](../skills/owner-mode/references/playbooks/intake.md) | Small procedures loaded only for the current step |
| [Frozen brief](../skills/owner-mode/assets/templates/03-worker-brief.md) | A worker task with a fixed contract and machine-readable scope |
| [Independent checker](../skills/owner-mode/assets/templates/04-checker-brief.md) | A read-only reviewer who must prove findings |
| [Verification skill](../skills/verify-owner-agent-scaffold/SKILL.md) | A project-local recipe that drives the real product path |
| [Rule-to-enforcement map](../skills/owner-mode/assets/templates/06-rule-enforcement-map.md) | A table pairing each repeated failure with its mechanism |
| [Measurement plan](../skills/owner-mode/assets/templates/09-measurement-plan.md) | Threshold, noise floor, limiter, repeats, and inconclusive state |
| [Progressive disclosure](../skills/owner-mode/SKILL.md) | A short entrypoint that routes to small references on demand |

## No-prose audit

Scope: `skills/owner-mode/SKILL.md`, `skills/owner-mode/references/**`, `skills/owner-mode/assets/templates/**`, `adapters/generic/AGENTS.snippet.md`, `adapters/generic/OWNER_AGENT.template.md`, and `adapters/orca/SOUL.template.md`.

- Before the second-pass restructure: 36,167 bytes across 18 agent-facing files.
- After the restructure and follow-up runtime/routing pass: 23,354 bytes across 21 agent-facing files, a net reduction of 12,813 bytes (35.4%).
- Always-loaded startup context tax on an initialized workspace (`AGENTS.md` + installed skill frontmatter), measured with `riglint v0.2.1 --project-only --plan`, dropped from 321 tok (`P=194`, `S=127`, 1 `RL-SKL-03` finding) to 234 tok (`P=105`, `S=129`, 0 findings), while `SKILL.md` gained explicit playbook/script links and `owner-agent.md` dropped the duplicated router table.
- The monolithic `playbooks.md` was replaced by seven small playbooks under `references/playbooks/`, so an agent loads only the current step.
- `checklists.md` was removed because its checks repeated the playbook exit criteria.
- `owner-agent.md` was reduced to red lines, the risk-tier table, a pointer to `SKILL.md`, and reporting rules.
- The 11 form-heavy templates became 9 templates used only when the work produces that artifact. The intake brief and L1 design brief were removed.
- L0 and L1 now keep the contract in the task record. For L1, the failing test, git diff, and real command output are the contract.
- Adapter templates and snippets were reduced to personalized context plus a pointer to the skill.
- The verification skill's repeated proof list was removed, and its evidence instructions now match what `npm run verify` prints before cleanup.

Mechanical checks added: required regular-file and directory checks, dynamic target expectations derived from the source skill directory, skill frontmatter parsing for both skills, local-link checks on generated entrypoints, raw placeholder checks including fenced code blocks, all-text secret scanning, macOS/Linux/Windows user-path checks, shared profile validation, single-entrypoint enforcement, and runtime checks for worker scope and evidence provenance.

Real violations caught during the pass included unresolved placeholder tokens in the new verification docs, an empty frontmatter description accepted by the old regex, and a symlink destination that `--force` previously followed outside the target.

Step 3 blinded ablation was not run. The surviving text is operational and policy guidance that needs a multi-run eval harness and judge. This repository does not have that harness yet, so the ablation remains an explicit gap rather than a claimed result.

## Interrogate

Two independent, read-only adversaries reviewed the working tree: one focused on documents, harness independence, and process claims; the other focused on scripts and boundary cases. A maintainer review also challenged the overall shape of the scaffold.

Verified findings:

- **P0: symlink write escape.** `--force` followed a symlink destination and could overwrite a file outside the target directory.
- **P1: validator blind spots.** Secret scanning covered only Markdown, absolute-path checks covered only macOS, target validation skipped skill frontmatter, broken entrypoint links, and raw placeholders inside fenced blocks. An empty frontmatter description and CRLF frontmatter were mishandled.
- **P1: profile schema drift.** The example profile accepted values that the initializer rejected.
- **P1: adapter mixing.** Running one adapter over another left two entrypoints while validation still passed.
- **P1: required-path checks.** A directory could masquerade as a required file.
- **P1: prose-heavy design.** The agent-facing surface was 36 KB with duplicated rules, a single 7.5 KB playbook, 11 templates, and Markdown brief gates on L0/L1.
- **P1: runtime contracts were prose-only.** Worker file ownership, evidence commit provenance, and completed command rows had no deterministic checks.
- **P1: quick-start validation collision.** Generating `./my-owner` inside the repository made repository validation scan the generated workspace and fail on its template placeholders.
- **P1: symlinked target directory bypass.** Target validation followed an intermediate symlinked skill directory, skipped its files during the walk, and still reported success.
- **P1: POSIX backslash normalization.** The worker-scope check normalized a root filename containing a backslash into a path under `src/`, allowing an out-of-scope change to pass.
- **P1: incomplete frontmatter parsing.** The line-based parser accepted malformed YAML flow syntax and an empty block-scalar description.
- **P1: non-runnable documentation examples.** Optional flags shown as `[--head HEAD]` inside shell blocks failed before the scripts ran in both zsh and bash.
- **P2: evidence and audit drift.** The verification skill asked for generated artifacts that were deleted without being printed, its proof list was duplicated, the no-prose inventory excluded it, and the process audit still had unfinished placeholder sections.
- **P2: static/dynamic coupling.** Template names and target files were hardcoded separately from the files the initializer copies.
- **P2: audit overclaims.** The first draft overstated shared profile strictness and regression coverage for the prose-heavy structural finding.

The two script reviewers independently reproduced the secret-scan and absolute-path gaps. Every script P0/P1 finding was reproduced before the corrective changes and re-run afterward; structural findings were verified by byte counts, file inventory, and diff inspection.

## Verification skill

Created `skills/verify-owner-agent-scaffold/` with Launch, Doctor, Drive, Evidence, Cleanup, Helpers, and a four-feature map. Added `scripts/verify.mjs` and `npm run verify`.

`npm run verify` now:

- runs the unit and runtime-check tests,
- validates the scaffold,
- initializes a generic owner workspace in a temporary path containing spaces,
- initializes an Orca bot home while seeding and checking managed-file sentinels,
- prints the target file lists before cleanup,
- validates both generated targets, and
- checks that dry-run leaves the target absent.

Runtime checks added under `skills/owner-mode/scripts/`:

- `check-worker-scope.mjs` compares the worker brief scope block with `git diff --name-only`, including untracked files or a commit range, and rejects trailing-slash directories (such as `src/`) with a `src/**` repair hint.
- `check-evidence.mjs` resolves the reported commit SHA against `HEAD` or `--head`, requires a clean working tree (ignoring the report file itself, unless `--allow-dirty`), requires at least one completed command row with exit code `0` (unless `--allow-nonzero-exit`), and rejects unresolved placeholders.

## Corrective changes

- `scripts/init.mjs`: resolves the target safely, rejects symlink targets/components/destinations, refuses mixed adapters, and validates dates as calendar dates.
- `scripts/profile.mjs`: one shared strict profile schema used by both initializer and validator; the checked-in example additionally requires `initializedAt`.
- `scripts/validate.mjs`: discovers scaffold files through Git-visible paths when available (falling back to a filesystem walk), skips ignored local outputs via `.gitignore`, expands path and key patterns, validates a restricted YAML frontmatter subset, rejects symlinked target directories, validates target frontmatter/links/raw placeholders, rejects dual entrypoints and non-regular required paths, and derives target expectations dynamically.
- `.gitignore` and Git-visible scaffold discovery: existing ignore rules for local demo output and profile copies (`my-owner/`, `profile.local.json`) now keep those outputs out of repository scans.
- `skills/owner-mode/scripts/check-worker-scope.mjs`: preserves Git's POSIX paths instead of treating backslashes as separators.
- `skills/owner-mode/`: compact contract, seven on-demand playbooks, nine templates, and two runtime check scripts.
- `scripts/verify.mjs` and `skills/verify-owner-agent-scaffold/`: print target file lists, document runtime checks, and align evidence instructions with cleanup behavior.
- `tests/init.test.mjs` and `tests/runtime.test.mjs`: regression coverage for every reproduced script P0/P1, positive runtime-check paths, split-playbook and template counts, and a 30 KB agent-facing guidance budget.
- `README.md`, `README.zh-CN.md`, `docs/design-notes.md`, and adapter docs: describe the lean structure and runtime checks.

## Verification results

Recorded after the final local run:

- `npm test`: 2 files, 32 tests passed.
- `npm run validate`: 46 files checked, 0 errors.
- `npm run verify`: 32 tests, scaffold validation, generic init (22 target files), Orca isolation (22 scaffold-owned target files plus 3 untouched sentinels), dry-run, and target validation passed on Node 22.22.0.

## Reflection

The first pass named pstack practices but did not apply them to the scaffold's own shape. Naming a practice in a design note is not evidence that the artifact follows it.

The highest-leverage changes were structural: split the monolith, remove the L0/L1 form gates, delete repeated rules, and move runtime contracts into scripts. The adversarial review found boundary bugs that the initial happy-path tests missed. The verification skill also needed its evidence instructions checked against what the command actually printed.

For the next iteration, run the no-prose inventory and adversarial boundary review before calling a public scaffold finished. Keep the blinded ablation as an explicit open gap until an evaluation harness exists.
