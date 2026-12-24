# Verify

Use before acceptance or release.

1. Identify the final commit and artifact.
2. Run the real entry point and user path. Compile-only results, self-report, and stale caches are insufficient.
3. Keep one canonical [05-evidence-report.md](../../assets/templates/05-evidence-report.md) in the internal task workspace (worker creates, rework updates, owner appends at acceptance; keep out of code diffs and public PRs) and reference its path instead of copying command tables.
4. Run `node skills/owner-mode/scripts/check-evidence.mjs --repo <repo> --report <report>` to confirm the reported commit matches `HEAD`, the working tree is clean (or `--allow-dirty`), and recorded commands exited 0 (or `--allow-nonzero-exit`).
5. Clean up side effects after saving evidence and confirm the evidence came from the final version.

Use **blast-radius** for high-risk changes. Name one or two facts the change's safety depends on, prove them with real code, and state the evidence strength.

For recurring user paths, create a project-local `verify-<app>` skill from [08-verification-skill.md](../../assets/templates/08-verification-skill.md) with Launch, Doctor, Drive, Evidence, Cleanup, Helpers, and a feature map. Run it end to end once and retain or print its artifacts long enough to inspect them.

For measurements, declare the decision question, metric and unit, threshold, noise floor, limiter, confounders, repeats, and order before running. Use [09-measurement-plan.md](../../assets/templates/09-measurement-plan.md). Compare performance with at least five alternating runs per side, confirm work occurs inside the timed interval, and report errors, repeats, median, range, and limitations. Missing limiter or incomplete measurement is `inconclusive`.

Exit when every claim has direct evidence from the final commit and any measurement is supported, rejected, or explicitly inconclusive.
