#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const PROFILE = join(ROOT, 'profile.example.json');

function run(label, command, args) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  console.log(`\n## ${label}`);
  console.log(`$ ${command} ${args.join(' ')}`);
  if (result.stdout) {
    console.log(result.stdout.trim());
  }
  if (result.stderr) {
    console.error(result.stderr.trim());
  }
  if (result.error) {
    throw new Error(`${label} could not start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status}`);
  }
  return result;
}

function assertFile(path) {
  if (!existsSync(path)) {
    throw new Error(`Expected file was not created: ${path}`);
  }
}

function listFiles(dir, base = dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath, base));
    } else if (entry.isFile()) {
      files.push(relative(base, fullPath));
    }
  }
  return files.sort();
}

function printTargetFiles(label, target, note = '') {
  const files = listFiles(target);
  console.log(`\nTarget files (${label}): ${files.length}${note}`);
  for (const file of files) {
    console.log(`- ${file}`);
  }
}

function main() {
  run('Unit tests', NPM, ['test']);
  run('Scaffold validation', NPM, ['run', 'validate']);

  const workspace = mkdtempSync(join(tmpdir(), 'owner-agent-verify-'));
  try {
    const genericTarget = join(workspace, 'generic owner');
    run('Initialize generic owner', process.execPath, [
      'scripts/init.mjs',
      '--profile', PROFILE,
      '--target', genericTarget,
      '--adapter', 'generic',
      '--date', '2026-12-24',
    ]);
    assertFile(join(genericTarget, 'OWNER_AGENT.md'));
    assertFile(join(genericTarget, 'skills', 'owner-mode', 'references', 'playbooks', 'verify.md'));
    assertFile(join(genericTarget, 'MEMORY.md'));
    assertFile(join(genericTarget, 'skills', 'owner-mode', 'SKILL.md'));
    assertFile(join(genericTarget, 'skills', 'owner-mode', 'assets', 'templates', '09-measurement-plan.md'));
    assertFile(join(genericTarget, 'skills', 'owner-mode', 'scripts', 'check-worker-scope.mjs'));
    assertFile(join(genericTarget, 'skills', 'owner-mode', 'scripts', 'check-evidence.mjs'));
    if (existsSync(join(genericTarget, 'SOUL.md'))) {
      throw new Error('Generic initialization unexpectedly created SOUL.md');
    }
    printTargetFiles('generic', genericTarget);
    run('Validate generic owner', process.execPath, [
      'scripts/validate.mjs',
      '--target', genericTarget,
    ]);

    const orcaTarget = join(workspace, 'orca bot home');
    mkdirSync(orcaTarget, { recursive: true });
    const managedAgents = 'managed agents\n';
    const managedClaude = '@AGENTS.md\n';
    const managedBot = '{"id":"fixture"}\n';
    writeFileSync(join(orcaTarget, 'AGENTS.md'), managedAgents, 'utf8');
    writeFileSync(join(orcaTarget, 'CLAUDE.md'), managedClaude, 'utf8');
    writeFileSync(join(orcaTarget, 'bot.json'), managedBot, 'utf8');

    run('Initialize Orca bot home', process.execPath, [
      'scripts/init.mjs',
      '--profile', PROFILE,
      '--target', orcaTarget,
      '--adapter', 'orca',
      '--date', '2026-12-24',
    ]);
    assertFile(join(orcaTarget, 'SOUL.md'));
    if (existsSync(join(orcaTarget, 'OWNER_AGENT.md'))) {
      throw new Error('Orca initialization unexpectedly created OWNER_AGENT.md');
    }
    assertFile(join(orcaTarget, 'MEMORY.md'));
    assertFile(join(orcaTarget, 'skills', 'owner-mode', 'SKILL.md'));
    if (readFileSync(join(orcaTarget, 'AGENTS.md'), 'utf8') !== managedAgents) {
      throw new Error('Orca adapter modified AGENTS.md');
    }
    if (readFileSync(join(orcaTarget, 'CLAUDE.md'), 'utf8') !== managedClaude) {
      throw new Error('Orca adapter modified CLAUDE.md');
    }
    if (readFileSync(join(orcaTarget, 'bot.json'), 'utf8') !== managedBot) {
      throw new Error('Orca adapter modified bot.json');
    }
    printTargetFiles('orca', orcaTarget, ' (includes 3 seeded Orca-managed sentinel files)');
    run('Validate Orca bot home', process.execPath, [
      'scripts/validate.mjs',
      '--target', orcaTarget,
    ]);

    const dryTarget = join(workspace, 'dry run owner');
    run('Dry-run initialization', process.execPath, [
      'scripts/init.mjs',
      '--profile', PROFILE,
      '--target', dryTarget,
      '--adapter', 'generic',
      '--dry-run',
      '--date', '2026-12-24',
    ]);
    if (existsSync(dryTarget)) {
      throw new Error('Dry-run created the target directory');
    }
    console.log('\nDry-run target remained absent: PASS');
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }

  console.log('\nVerification passed: tests, validation, runtime-check tests, generic init, Orca adapter isolation, and dry-run.');
}

try {
  main();
} catch (error) {
  console.error(`Verification failed: ${error.message}`);
  process.exit(1);
}
