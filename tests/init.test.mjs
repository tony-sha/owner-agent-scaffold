import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INIT = join(ROOT, 'scripts', 'init.mjs');
const VALIDATE = join(ROOT, 'scripts', 'validate.mjs');
const PROFILE = join(ROOT, 'profile.example.json');

function runNode(args, cwd = ROOT) {
  return spawnSync(process.execPath, args, {
    cwd,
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

function copyScaffold(parent) {
  const destination = join(parent, 'scaffold');
  cpSync(ROOT, destination, {
    recursive: true,
    filter: (source) => !source.split(sep).some((part) => part === '.git' || part === 'node_modules'),
  });
  return destination;
}

function initTarget(target, adapter = 'generic', extraArgs = []) {
  return runNode([
    INIT,
    '--profile', PROFILE,
    '--target', target,
    '--adapter', adapter,
    '--date', '2026-12-24',
    ...extraArgs,
  ]);
}

function validateTarget(target) {
  return runNode([VALIDATE, '--target', target]);
}

function fakeModernKey() {
  return ['sk', 'proj', 'A'.repeat(24)].join('-');
}

test('agent-facing guidance stays lean and uses split playbooks', () => {
  const skillDir = join(ROOT, 'skills', 'owner-mode');
  assert.equal(existsSync(join(skillDir, 'references', 'playbooks.md')), false);
  assert.equal(existsSync(join(skillDir, 'references', 'checklists.md')), false);
  const playbooks = readdirSync(join(skillDir, 'references', 'playbooks')).filter((name) => name.endsWith('.md'));
  assert.equal(playbooks.length, 7);
  const templates = readdirSync(join(skillDir, 'assets', 'templates')).filter((name) => name.endsWith('.md'));
  assert.equal(templates.length, 9);
  assert.equal(existsSync(join(skillDir, 'assets', 'templates', '01-intake-brief.md')), false);
  assert.equal(existsSync(join(skillDir, 'assets', 'templates', '02-design-l1.md')), false);

  const agentFacing = [
    join(skillDir, 'SKILL.md'),
    join(skillDir, 'references', 'owner-agent.md'),
    ...playbooks.map((name) => join(skillDir, 'references', 'playbooks', name)),
    ...templates.map((name) => join(skillDir, 'assets', 'templates', name)),
    join(ROOT, 'adapters', 'generic', 'AGENTS.snippet.md'),
    join(ROOT, 'adapters', 'generic', 'OWNER_AGENT.template.md'),
    join(ROOT, 'adapters', 'orca', 'SOUL.template.md'),
  ];
  const totalBytes = agentFacing.reduce((total, file) => total + readFileSync(file).length, 0);
  assert.ok(totalBytes <= 30000, `agent-facing guidance grew to ${totalBytes} bytes`);
});

test('generic init creates a validated owner workspace', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const init = initTarget(target);
    assert.equal(init.status, 0, init.stderr);
    assert.ok(existsSync(join(target, 'OWNER_AGENT.md')));
    assert.equal(existsSync(join(target, 'SOUL.md')), false);
    assert.ok(existsSync(join(target, 'MEMORY.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'SKILL.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'references', 'playbooks', 'verify.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'assets', 'templates', '09-measurement-plan.md')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'scripts', 'check-worker-scope.mjs')));
    assert.ok(existsSync(join(target, 'skills', 'owner-mode', 'scripts', 'check-evidence.mjs')));
    assert.equal(existsSync(join(target, 'skills', 'owner-mode', 'assets', 'templates', '01-intake-brief.md')), false);

    const entrypoint = readFileSync(join(target, 'OWNER_AGENT.md'), 'utf8');
    assert.match(entrypoint, /Example Product Owner/);
    assert.doesNotMatch(entrypoint, /\{\{[A-Z0-9_]+\}\}/);

    const validate = validateTarget(target);
    assert.equal(validate.status, 0, validate.stderr);
    assert.match(validate.stdout, /Target validation passed/);
  });
});

test('quick start inside a Git checkout does not break repository validation', () => {
  withTempDir((dir) => {
    const scaffold = copyScaffold(dir);
    const gitInit = spawnSync('git', ['-C', scaffold, 'init', '-q'], { encoding: 'utf8' });
    assert.equal(gitInit.status, 0, gitInit.stderr);
    const target = join(scaffold, 'my-owner');
    const init = runNode([
      join(scaffold, 'scripts', 'init.mjs'),
      '--profile', join(scaffold, 'profile.example.json'),
      '--target', target,
      '--adapter', 'generic',
      '--date', '2026-12-24',
    ], scaffold);
    assert.equal(init.status, 0, init.stderr);

    const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
    assert.equal(validate.status, 0, validate.stderr);
  });
});

test('orca adapter writes SOUL.md and leaves Orca-managed files untouched', () => {
  withTempDir((dir) => {
    const target = join(dir, 'bot-home');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'AGENTS.md'), 'managed agents\n', 'utf8');
    writeFileSync(join(target, 'CLAUDE.md'), '@AGENTS.md\n', 'utf8');
    writeFileSync(join(target, 'bot.json'), '{"id":"fixture"}\n', 'utf8');

    const init = initTarget(target, 'orca');
    assert.equal(init.status, 0, init.stderr);
    assert.ok(existsSync(join(target, 'SOUL.md')));
    assert.equal(existsSync(join(target, 'OWNER_AGENT.md')), false);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), 'managed agents\n');
    assert.equal(readFileSync(join(target, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
    assert.equal(readFileSync(join(target, 'bot.json'), 'utf8'), '{"id":"fixture"}\n');

    const validate = validateTarget(target);
    assert.equal(validate.status, 0, validate.stderr);
  });
});

test('dry-run does not create the target directory', () => {
  withTempDir((dir) => {
    const target = join(dir, 'dry-run-owner');
    const init = initTarget(target, 'generic', ['--dry-run']);
    assert.equal(init.status, 0, init.stderr);
    assert.equal(existsSync(target), false);
    assert.match(init.stdout, /Dry run:/);
  });
});

test('init skips existing files unless --force is passed', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const first = initTarget(target);
    assert.equal(first.status, 0, first.stderr);

    writeFileSync(join(target, 'MEMORY.md'), 'custom memory\n', 'utf8');
    const second = initTarget(target);
    assert.equal(second.status, 0, second.stderr);
    assert.equal(readFileSync(join(target, 'MEMORY.md'), 'utf8'), 'custom memory\n');

    const forced = initTarget(target, 'generic', ['--force']);
    assert.equal(forced.status, 0, forced.stderr);
    assert.match(readFileSync(join(target, 'MEMORY.md'), 'utf8'), /Initialized from owner-agent-scaffold/);
  });
});

test('validator rejects unresolved placeholders in generated files', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const entrypoint = join(target, 'OWNER_AGENT.md');
    writeFileSync(entrypoint, `${readFileSync(entrypoint, 'utf8')}\n{{UNRESOLVED}}\n`, 'utf8');

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /unresolved placeholder/);
  });
});

test('validator rejects unresolved placeholders inside fenced code blocks', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const entrypoint = join(target, 'OWNER_AGENT.md');
    writeFileSync(entrypoint, `${readFileSync(entrypoint, 'utf8')}\n\`\`\`text\n{{UNRESOLVED}}\n\`\`\`\n`, 'utf8');

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /unresolved placeholder/);
  });
});

test('validator rejects broken local links in generated entrypoints', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const entrypoint = join(target, 'OWNER_AGENT.md');
    writeFileSync(entrypoint, `${readFileSync(entrypoint, 'utf8')}\n[Missing guide](missing-guide.md)\n`, 'utf8');

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /broken local link/);
  });
});

test('validator rejects invalid skill frontmatter in an initialized target', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    writeFileSync(
      join(target, 'skills', 'owner-mode', 'SKILL.md'),
      '---\nname: owner-mode\ndescription: valid\n',
      'utf8',
    );

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /closing YAML frontmatter delimiter/);
  });
});

test('scaffold validator rejects an empty frontmatter description', () => {
  withTempDir((dir) => {
    const scaffold = copyScaffold(dir);
    writeFileSync(
      join(scaffold, 'skills', 'owner-mode', 'SKILL.md'),
      '---\nname: owner-mode\ndescription:\nmetadata:\n  short-description: test\n---\n# Owner Mode\n',
      'utf8',
    );

    const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /frontmatter description is required/);
  });
});

test('scaffold validator rejects malformed YAML and empty block-scalar descriptions', () => {
  withTempDir((dir) => {
    const cases = [
      {
        name: 'malformed',
        content: '---\nname: owner-mode\ndescription: [unterminated\n---\n# Owner Mode\n',
        pattern: /invalid YAML frontmatter value/,
      },
      {
        name: 'empty-block',
        content: '---\nname: owner-mode\ndescription: >-\nmetadata:\n  short-description: test\n---\n# Owner Mode\n',
        pattern: /frontmatter description is required/,
      },
    ];

    for (const testCase of cases) {
      const caseDir = join(dir, testCase.name);
      mkdirSync(caseDir);
      const scaffold = copyScaffold(caseDir);
      writeFileSync(join(scaffold, 'skills', 'owner-mode', 'SKILL.md'), testCase.content, 'utf8');
      const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
      assert.equal(validate.status, 1, `${testCase.name} unexpectedly passed`);
      assert.match(validate.stderr, testCase.pattern);
    }
  });
});

test('validator accepts CRLF skill frontmatter', () => {
  withTempDir((dir) => {
    const scaffold = copyScaffold(dir);
    const skillPath = join(scaffold, 'skills', 'owner-mode', 'SKILL.md');
    writeFileSync(skillPath, readFileSync(skillPath, 'utf8').replace(/\n/g, '\r\n'), 'utf8');

    const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
    assert.equal(validate.status, 0, validate.stderr);
  });
});

test('scaffold validator scans non-Markdown files for secrets', () => {
  withTempDir((dir) => {
    const scaffold = copyScaffold(dir);
    const profilePath = join(scaffold, 'profile.example.json');
    const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
    profile.probeSecret = fakeModernKey();
    writeFileSync(profilePath, `${JSON.stringify(profile, null, 2)}\n`, 'utf8');

    const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /profile\.example\.json: possible OpenAI-style key/);
  });
});

test('scaffold validator rejects macOS, Linux, and Windows absolute user paths', () => {
  withTempDir((dir) => {
    const scaffold = copyScaffold(dir);
    const macPath = ['', 'Users', 'alice', 'private'].join('/');
    const linuxPath = ['', 'home', 'alice', 'private'].join('/');
    const windowsPath = ['C:', 'Users', 'alice', 'private'].join('\\');
    writeFileSync(
      join(scaffold, 'docs', 'path-probe.md'),
      `macOS: ${macPath}\nLinux: ${linuxPath}\nWindows: ${windowsPath}\n`,
      'utf8',
    );

    const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /possible absolute macOS user path/);
    assert.match(validate.stderr, /possible absolute Linux user path/);
    assert.match(validate.stderr, /possible absolute Windows user path/);
  });
});

test('scaffold profile validation matches initializer schema checks', () => {
  withTempDir((dir) => {
    const cases = [
      { name: 'adapter', mutate: (profile) => { profile.adapter = 'bogus'; }, pattern: /adapter/ },
      { name: 'date', mutate: (profile) => { profile.initializedAt = '2026-02-30'; }, pattern: /initializedAt/ },
      { name: 'products', mutate: (profile) => { profile.products = ['Example Product', 42]; }, pattern: /products|entry/ },
      { name: 'boundaries', mutate: (profile) => { profile.boundaries = ['valid', 42]; }, pattern: /boundaries/ },
      { name: 'reporting', mutate: (profile) => { profile.reporting = '   '; }, pattern: /reporting/ },
    ];

    for (const testCase of cases) {
      const caseDir = join(dir, testCase.name);
      mkdirSync(caseDir);
      const scaffold = copyScaffold(caseDir);
      const profilePath = join(scaffold, 'profile.example.json');
      const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
      testCase.mutate(profile);
      writeFileSync(profilePath, `${JSON.stringify(profile, null, 2)}\n`, 'utf8');

      const validate = runNode([join(scaffold, 'scripts', 'validate.mjs')], scaffold);
      assert.equal(validate.status, 1, `${testCase.name} unexpectedly passed`);
      assert.match(validate.stderr, testCase.pattern);
    }
  });
});

test('initializer rejects invalid calendar dates', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    const result = runNode([
      INIT,
      '--profile', PROFILE,
      '--target', target,
      '--date', '2026-02-30',
    ]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /valid YYYY-MM-DD date/);
    assert.equal(existsSync(target), false);
  });
});

test('initializer refuses to mix adapters and validator rejects dual entrypoints', () => {
  withTempDir((dir) => {
    const genericTarget = join(dir, 'generic-owner');
    assert.equal(initTarget(genericTarget, 'generic').status, 0);
    const mixed = initTarget(genericTarget, 'orca');
    assert.equal(mixed.status, 1);
    assert.match(mixed.stderr, /Refusing to mix adapters/);
    assert.equal(existsSync(join(genericTarget, 'SOUL.md')), false);

    writeFileSync(join(genericTarget, 'SOUL.md'), '# Other entrypoint\n', 'utf8');
    const dual = validateTarget(genericTarget);
    assert.equal(dual.status, 1);
    assert.match(dual.stderr, /conflicting generated entrypoints/);

    const orcaTarget = join(dir, 'orca-owner');
    assert.equal(initTarget(orcaTarget, 'orca').status, 0);
    const reverse = initTarget(orcaTarget, 'generic');
    assert.equal(reverse.status, 1);
    assert.match(reverse.stderr, /Refusing to mix adapters/);
    assert.equal(existsSync(join(orcaTarget, 'OWNER_AGENT.md')), false);
  });
});

test('validator rejects a directory masquerading as a required file', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const skillPath = join(target, 'skills', 'owner-mode', 'SKILL.md');
    rmSync(skillPath, { force: true });
    mkdirSync(skillPath);

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /required path is not a regular file: skills\/owner-mode\/SKILL\.md/);
  });
});

test('validator rejects a symlinked directory inside target skills', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const references = join(target, 'skills', 'owner-mode', 'references');
    const outside = join(dir, 'outside-references');
    cpSync(references, outside, { recursive: true });
    rmSync(references, { recursive: true, force: true });
    symlinkSync(outside, references, 'dir');
    const outsideGuide = join(outside, 'owner-agent.md');
    writeFileSync(outsideGuide, `${readFileSync(outsideGuide, 'utf8')}\n{{UNRESOLVED}}\n`, 'utf8');

    const validate = validateTarget(target);
    assert.equal(validate.status, 1);
    assert.match(validate.stderr, /symbolic link is not allowed/);
  });
});

test('init --force refuses a directory at a scaffold-owned file path', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const memoryPath = join(target, 'MEMORY.md');
    rmSync(memoryPath, { force: true });
    mkdirSync(memoryPath);

    const forced = initTarget(target, 'generic', ['--force']);
    assert.equal(forced.status, 1);
    assert.match(forced.stderr, /non-regular path/);
  });
});

test('init --force refuses a symlink destination and preserves the external file', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const outside = join(dir, 'outside.txt');
    writeFileSync(outside, 'do not touch\n', 'utf8');
    const memoryPath = join(target, 'MEMORY.md');
    rmSync(memoryPath, { force: true });
    symlinkSync(outside, memoryPath, 'file');

    const forced = initTarget(target, 'generic', ['--force']);
    assert.equal(forced.status, 1);
    assert.match(forced.stderr, /symbolic link/i);
    assert.equal(readFileSync(outside, 'utf8'), 'do not touch\n');
  });
});

test('init --force refuses a symlinked directory component', () => {
  withTempDir((dir) => {
    const target = join(dir, 'owner');
    assert.equal(initTarget(target).status, 0);
    const outsideDir = join(dir, 'outside-skills');
    mkdirSync(outsideDir);
    writeFileSync(join(outsideDir, 'SKILL.md'), 'outside marker\n', 'utf8');
    const skillTarget = join(target, 'skills', 'owner-mode');
    rmSync(skillTarget, { recursive: true, force: true });
    symlinkSync(outsideDir, skillTarget, 'dir');

    const forced = initTarget(target, 'generic', ['--force']);
    assert.equal(forced.status, 1);
    assert.match(forced.stderr, /symbolic link/i);
    assert.equal(readFileSync(join(outsideDir, 'SKILL.md'), 'utf8'), 'outside marker\n');
  });
});

test('init refuses a symlink as the target directory', () => {
  withTempDir((dir) => {
    const realTarget = join(dir, 'real-target');
    mkdirSync(realTarget);
    const linkedTarget = join(dir, 'linked-target');
    symlinkSync(realTarget, linkedTarget, 'dir');

    const result = initTarget(linkedTarget);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Target must not be a symbolic link/);
    assert.equal(existsSync(join(realTarget, 'OWNER_AGENT.md')), false);
  });
});
