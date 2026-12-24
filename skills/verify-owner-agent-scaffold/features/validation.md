# Scaffold and Target Validation

## Sub-features

- Required regular-file and directory checks
- Dynamic target expectations derived from `skills/owner-mode/`
- YAML frontmatter parsing for both skills, including CRLF and empty-description checks
- Local Markdown link checks in the scaffold and generated entrypoints
- Placeholder checks on generated text, including fenced code blocks
- Secret scanning across all scaffold text files
- Absolute-user-path checks for macOS, Linux, and Windows
- Git-aware scaffold file discovery that skips ignored local outputs
- Symlink rejection for target skill directories and required paths
- Profile schema shared with the initializer
- Single-entrypoint enforcement for generic and Orca workspaces
- Zero-dependency package check

## How to get to it (user POV)

Run validation from the repository root before committing changes or after generating a new owner workspace.

## Driving it with Node CLI

```bash
npm run validate
node scripts/validate.mjs --target /tmp/generic-owner
```

## Gotchas

- Templates intentionally contain placeholder tokens. Generated entrypoints and non-template skill files must not.
- Keep local links relative and valid.
- Keep secrets, private data, and absolute user paths out of every tracked file, including JSON, scripts, and workflows.
- A required path that is a directory or symbolic link is rejected.
- Generated demo workspaces such as `my-owner/` and `profile.local.json` are ignored by Git and skipped by repository validation in a checkout.
- Frontmatter uses a restricted YAML subset; malformed flow syntax and empty block-scalar descriptions are rejected.
- The package must stay free of runtime and development dependencies.
