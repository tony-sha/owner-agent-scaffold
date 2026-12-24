import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INIT = join(ROOT, 'scripts', 'init.mjs');
const VALIDATE = join(ROOT, 'scripts', 'validate.mjs');
const PROFILE = join(ROOT, 'profile.example.json');

function runNode(args) {
  return spawnSync(process.execPath, args, {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'owner-agent-scaffold-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('generic init creates a validated owner workspace', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const init = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--adapter', 'generic',
      '--date', '2026-12-24',
    ]);
    assert.equal(init.status, 0, init.stderr);
    assert.ok(existsSync(join(target, 'OWNER_AGENT.md')));
    assert.ok(existsSync(join(target, 'MEMORY.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'SKILL.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'assets', 'templates', '01-intake-brief.md')));

    const entrypoint = readFileSync(join(target, 'OWNER_AGENT.md'), 'utf8');
    assert.match(entrypoint, /Example Product Owner/);
    assert.doesNotMatch(entrypoint, /\{\{[A-Z0-9_]+\}\}/);

    const validate = runNode([VALIDATE, '--target', target]);
    assert.equal(validate.status, 0, validate.stderr);
    assert.match(validate.stdout, /Target validation passed/);
  });
});

test('orca adapter writes SOUL.md and leaves Orca-managed files untouched', () => {
  withTempDir((dir) => {
    const target = join(dir, 'bot-home');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'AGENTS.md'), 'managed agents\n', 'utf8');
    writeFileSync(join(target, 'CLAUDE.md'), '@AGENTS.md\n', 'utf8');
    writeFileSync(join(target, 'bot.json'), '{"id":"fixture"}\n', 'utf8');

    const init = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--adapter', 'orca',
      '--date', '2026-12-24',
    ]);
    assert.equal(init.status, 0, init.stderr);
    assert.ok(existsSync(join(target, 'SOUL.md')));
    assert.equal(existsSync(join(target, 'OWNER_AGENT.md')), false);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), 'managed agents\n');
    assert.equal(readFileSync(join(target, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
    assert.equal(readFileSync(join(target, 'bot.json'), 'utf8'), '{"id":"fixture"}\n');

    const validate = runNode([VALIDATE, '--target', target]);
    assert.equal(validate.status, 0, validate.stderr);
  });
});

test('dry-run does not create the target directory', () => {
  withTempDir((dir) => {
    const target = join(dir, 'dry-run-owner');
    const init = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--dry-run',
      '--date', '2026-12-24',
    ]);
    assert.equal(init.status, 0, init.stderr);
    assert.equal(existsSync(target), false);
    assert.match(init.stdout, /Dry run:/);
  });
});

test('init skips existing files unless --force is passed', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const first = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--date', '2026-12-24',
    ]);
    assert.equal(first.status, 0, first.stderr);

    writeFileSync(join(target, 'MEMORY.md'), 'custom memory\n', 'utf8');
    const second = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--date', '2026-12-24',
    ]);
    assert.equal(second.status, 0, second.stderr);
    assert.equal(readFileSync(join(target, 'MEMORY.md'), 'utf8'), 'custom memory\n');

    const forced = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--date', '2026-12-24',
      '--force',
    ]);
    assert.equal(forced.status, 0, forced.stderr);
    assert.match(readFileSync(join(target, 'MEMORY.md'), 'utf8'), /Initialized from owner-agent-scaffold/);
  });
});

test('validator rejects unresolved placeholders in generated files', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const init = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--date', '2026-12-24',
    ]);
    assert.equal(init.status, 0, init.stderr);

    const entrypoint = join(target, 'OWNER_AGENT.md');
    writeFileSync(entrypoint, `${readFileSync(entrypoint, 'utf8')}\n{{UNRESOLVED}}\n`, 'utf8');

    const validate = runNode([VALIDATE, '--target', target]);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /unresolved placeholder/);
  });
});
