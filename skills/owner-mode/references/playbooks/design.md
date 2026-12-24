# Design

Apply the laziness protocol before adding structure:

1. Delete or reuse before adding.
2. Choose the smallest change that satisfies the contract.
3. If a cheap reversible prototype can settle a choice, run it and record the result.
4. Apply the sharpen questions from [intake.md](intake.md) when the choice is non-trivial.

## L0 and L1

Do not create a Markdown design brief. For L0, record the exact change, acceptance check, and privacy or distribution impact in the task record. For L1, reproduce the defect with a failing test first. The failing test, git diff, and real command output are the contract. Stop and re-tier if the root cause is unclear, the change crosses a module, or it touches security, privacy, protocol, or a core rule.

## L2

Use [01-design-l2.md](../../assets/templates/01-design-l2.md) and keep it to one page: goal and boundary, behavior contract, interfaces and state, acceptance, verification, risks, and rollback.

Exit when a worker can implement without making a product or contract decision.

## L3

Use [02-design-l3.md](../../assets/templates/02-design-l3.md). Add alternatives and tradeoffs, architecture and data contracts, security and privacy analysis, untrusted-input boundaries, rollback plan, E2E matrix, metrics, and human approval gates.

Use a read-only design review before implementation when the problem has multiple valid solutions, a migration, an irreversible step, a security or protocol boundary, or verification is hard.

Exit when rollback, E2E coverage, acceptance criteria, and approval gates are explicit.
