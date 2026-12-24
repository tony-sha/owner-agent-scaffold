import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCOPE_CHECK = join(ROOT, 'skills', 'owner-mode', 'scripts', 'check-worker-scope.mjs');
const EVIDENCE_CHECK = join(ROOT, 'skills', 'owner-mode', 'scripts', 'check-evidence.mjs');

function runNode(args) {
  return spawnSync(process.execPath, args, {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

function runGit(repo, args) {
  const result = spawnSync('git', ['-C', repo, ...args], {
    encoding: 'utf8',
  });
  if (result.error) {
    throw new Error(result.error.message);
  }
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

function commitAll(repo, message) {
  runGit(repo, ['add', '-A']);
  runGit(repo, [
    '-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid',
    'commit', '-m', message,
  ]);
  return runGit(repo, ['rev-parse', 'HEAD']);
}

function withTempRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'owner-agent-runtime-'));
  try {
    const repo = join(dir, 'repo');
    mkdirSync(repo);
    runGit(repo, ['init', '-q']);
    fn({ dir, repo });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function writeBrief(path, scopeLines) {
  writeFileSync(
    path,
    [
      '# Worker Brief',
      '',
      '## File ownership',
      '',
      '<!-- scope:start -->',
      ...scopeLines.map((line) => `- \`${line}\``),
      '<!-- scope:end -->',
      '',
    ].join('\n'),
    'utf8',
  );
}

test('worker scope check rejects changed files outside the brief and accepts in-scope changes', () => {
  withTempRepo(({ dir, repo }) => {
    mkdirSync(join(repo, 'src'));
    mkdirSync(join(repo, 'tests'));
    writeFileSync(join(repo, 'src', 'a.txt'), 'a\n', 'utf8');
    writeFileSync(join(repo, 'tests', 'a.test.txt'), 'test\n', 'utf8');
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const base = commitAll(repo, 'base');

    writeFileSync(join(repo, 'src', 'a.txt'), 'changed\n', 'utf8');
    writeFileSync(join(repo, 'src', 'new.txt'), 'new\n', 'utf8');
    writeFileSync(join(repo, 'README.md'), 'outside scope\n', 'utf8');
    const brief = join(dir, 'worker-brief.md');
    writeBrief(brief, ['src/**', 'tests/**']);

    const rejected = runNode([SCOPE_CHECK, '--repo', repo, '--brief', brief, '--base', base]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /outside allowed scope/);
    assert.match(rejected.stderr, /README\.md/);

    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const accepted = runNode([SCOPE_CHECK, '--repo', repo, '--brief', brief, '--base', base]);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.match(accepted.stdout, /Worker scope check passed: 2 changed file/);

    const allowedHead = commitAll(repo, 'allowed change');
    const committed = runNode([
      SCOPE_CHECK,
      '--repo', repo,
      '--brief', brief,
      '--base', base,
      '--head', allowedHead,
    ]);
    assert.equal(committed.status, 0, committed.stderr);

    writeFileSync(join(repo, 'README.md'), 'later outside change\n', 'utf8');
    const outsideHead = commitAll(repo, 'outside change');
    const committedOutside = runNode([
      SCOPE_CHECK,
      '--repo', repo,
      '--brief', brief,
      '--base', allowedHead,
      '--head', outsideHead,
    ]);
    assert.equal(committedOutside.status, 1);
    assert.match(committedOutside.stderr, /README\.md/);
  });
});

test('worker scope check rejects a brief without a machine-readable scope block', () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const base = commitAll(repo, 'base');
    const brief = join(dir, 'worker-brief.md');
    writeFileSync(brief, '# Worker Brief\n\nOwned: src/**\n', 'utf8');

    const result = runNode([SCOPE_CHECK, '--repo', repo, '--brief', brief, '--base', base]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /missing the <!-- scope:start -->/);
  });
});

test('worker scope check keeps POSIX backslashes as filename characters', { skip: process.platform === 'win32' }, () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const base = commitAll(repo, 'base');
    writeFileSync(join(repo, 'src\\secret.txt'), 'outside\n', 'utf8');
    const brief = join(dir, 'worker-brief.md');
    writeBrief(brief, ['src/*']);

    const result = runNode([SCOPE_CHECK, '--repo', repo, '--brief', brief, '--base', base]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /src\\secret\.txt/);
  });
});

test('evidence check accepts a matching commit and completed command row', () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const head = commitAll(repo, 'base');
    const report = join(dir, 'evidence.md');
    writeFileSync(
      report,
      [
        '# Evidence Report',
        '',
        `- Commit SHA: ${head}`,
        '',
        '## Commands and outputs',
        '',
        '| Command | Exit code | Observed output |',
        '| --- | --- | --- |',
        '| `node --version` | 0 | v22.0.0 |',
        '',
        '## Verdict',
        '',
        'Passed.',
        '',
      ].join('\n'),
      'utf8',
    );

    const result = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Evidence check passed/);
    assert.match(result.stdout, /1 command row/);
  });
});

test('evidence check rejects a stale commit, missing command row, and unresolved placeholder', () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const base = commitAll(repo, 'base');
    const report = join(dir, 'evidence.md');
    const commandTable = [
      '## Commands and outputs',
      '',
      '| Command | Exit code | Observed output |',
      '| --- | --- | --- |',
      '| `node --version` | 0 | v22.0.0 |',
    ];

    writeFileSync(join(repo, 'README.md'), 'next\n', 'utf8');
    commitAll(repo, 'next');
    writeFileSync(
      report,
      `# Evidence Report\n\n- Commit SHA: ${base}\n\n${commandTable.join('\n')}\n`,
      'utf8',
    );
    const stale = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report]);
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /resolves to/);

    writeFileSync(report, `# Evidence Report\n\n- Commit SHA: ${base}\n\nNo commands.\n`, 'utf8');
    const noRows = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report, '--head', base]);
    assert.equal(noRows.status, 1);
    assert.match(noRows.stderr, /at least one completed row/);

    writeFileSync(
      report,
      '# Evidence Report\n\n- Commit SHA: {{COMMIT_SHA}}\n\n## Commands and outputs\n',
      'utf8',
    );
    const placeholder = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report, '--head', base]);
    assert.equal(placeholder.status, 1);
    assert.match(placeholder.stderr, /placeholder/);
  });
});

test('worker scope check rejects trailing-slash directory patterns with a repair hint', () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const base = commitAll(repo, 'base');
    const brief = join(dir, 'worker-brief.md');
    writeBrief(brief, ['src/']);

    const result = runNode([SCOPE_CHECK, '--repo', repo, '--brief', brief, '--base', base]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /src\/\*\*/);
  });
});

test('evidence check rejects non-zero exit codes and dirty working trees by default', () => {
  withTempRepo(({ dir, repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const head = commitAll(repo, 'base');
    const report = join(dir, 'evidence.md');

    writeFileSync(
      report,
      [
        '# Evidence Report',
        '',
        `- Commit SHA: ${head}`,
        '',
        '## Commands and outputs',
        '',
        '| Command | Exit code | Observed output |',
        '| --- | --- | --- |',
        '| `npm test` | 1 | failed |',
        '',
      ].join('\n'),
      'utf8',
    );
    const nonzero = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report]);
    assert.equal(nonzero.status, 1);
    assert.match(nonzero.stderr, /non-zero exit code/);

    const allowedNonzero = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report, '--allow-nonzero-exit']);
    assert.equal(allowedNonzero.status, 0, allowedNonzero.stderr);

    writeFileSync(
      report,
      [
        '# Evidence Report',
        '',
        `- Commit SHA: ${head}`,
        '',
        '## Commands and outputs',
        '',
        '| Command | Exit code | Observed output |',
        '| --- | --- | --- |',
        '| `npm test` | 0 | ok |',
        '',
      ].join('\n'),
      'utf8',
    );
    writeFileSync(join(repo, 'README.md'), 'dirty\n', 'utf8');
    const dirty = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report]);
    assert.equal(dirty.status, 1);
    assert.match(dirty.stderr, /uncommitted changes/);

    const allowedDirty = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', report, '--allow-dirty']);
    assert.equal(allowedDirty.status, 0, allowedDirty.stderr);
  });
});

test('evidence check ignores an untracked report file inside the repository while catching other dirty files', () => {
  withTempRepo(({ repo }) => {
    writeFileSync(join(repo, 'README.md'), 'base\n', 'utf8');
    const head = commitAll(repo, 'base');
    const inRepoReport = join(repo, 'evidence-report.md');
    writeFileSync(
      inRepoReport,
      [
        '# Evidence Report',
        '',
        `- Commit SHA: ${head}`,
        '',
        '## Commands and outputs',
        '',
        '| Command | Exit code | Observed output |',
        '| --- | --- | --- |',
        '| `npm test` | 0 | ok |',
        '',
      ].join('\n'),
      'utf8',
    );

    const selfOnly = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', inRepoReport]);
    assert.equal(selfOnly.status, 0, selfOnly.stderr);

    writeFileSync(join(repo, 'README.md'), 'modified\n', 'utf8');
    const otherDirty = runNode([EVIDENCE_CHECK, '--repo', repo, '--report', inRepoReport]);
    assert.equal(otherDirty.status, 1);
    assert.match(otherDirty.stderr, /README\.md/);
  });
});
