#!/usr/bin/env node
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isValidDate, normalizeProfile } from './profile.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED_SCAFFOLD_FILES = [
  '.gitignore',
  'README.md',
  'README.zh-CN.md',
  'LICENSE',
  'package.json',
  'profile.example.json',
  'skills/owner-mode/SKILL.md',
  'skills/owner-mode/references/owner-agent.md',
  'skills/owner-mode/scripts/check-worker-scope.mjs',
  'skills/owner-mode/scripts/check-evidence.mjs',
  'adapters/README.md',
  'adapters/generic/AGENTS.snippet.md',
  'adapters/generic/OWNER_AGENT.template.md',
  'adapters/orca/README.md',
  'adapters/orca/SOUL.template.md',
  'docs/design-notes.md',
  'docs/process-audit.md',
  'scripts/init.mjs',
  'scripts/profile.mjs',
  'scripts/validate.mjs',
  'scripts/verify.mjs',
  'skills/verify-owner-agent-scaffold/SKILL.md',
  'skills/verify-owner-agent-scaffold/features/README.md',
  'skills/verify-owner-agent-scaffold/features/generic-init.md',
  'skills/verify-owner-agent-scaffold/features/orca-adapter.md',
  'skills/verify-owner-agent-scaffold/features/validation.md',
  'skills/verify-owner-agent-scaffold/features/runtime-checks.md',
  'tests/init.test.mjs',
  'tests/runtime.test.mjs',
  '.github/workflows/ci.yml',
];
const REQUIRED_SCAFFOLD_DIRS = [
  'skills/owner-mode/references/playbooks',
  'skills/owner-mode/assets/templates',
  'skills/verify-owner-agent-scaffold/features',
];
const KNOWN_PLACEHOLDERS = new Set([
  'AGENT_NAME',
  'AGENT_SLUG',
  'MISSION',
  'PRODUCTS',
  'REPORTING',
  'BOUNDARIES',
  'INIT_DATE',
  'SCAFFOLD_VERSION',
]);
const SECRET_PATTERNS = [
  { name: 'absolute macOS user path', regex: /\/Users\/[A-Za-z0-9._-]+/g },
  { name: 'absolute Linux user path', regex: /\/home\/[A-Za-z0-9._-]+/g },
  { name: 'absolute Windows user path', regex: /[A-Za-z]:[\\/]Users[\\/][A-Za-z0-9._-]+/g },
  { name: 'GitHub token', regex: /gh[pousr]_[A-Za-z0-9]{20,}/g },
  { name: 'GitHub fine-grained token', regex: /github_pat_[A-Za-z0-9_]{20,}/g },
  { name: 'OpenAI-style key', regex: /sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}/g },
  { name: 'AWS access key', regex: /AKIA[0-9A-Z]{16}/g },
  { name: 'private key block', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

function usage() {
  return `Usage:
  node scripts/validate.mjs [--target <directory>]

Without --target, validate the scaffold repository.
With --target, validate an initialized owner-agent workspace.`;
}

function parseArgs(argv) {
  const args = { help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--target') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('Missing value for --target');
      }
      args.target = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function walkFiles(dir, base = dir, filter = () => true) {
  const files = [];
  if (!existsSync(dir)) {
    return files;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') {
      continue;
    }
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath, base, filter));
    } else if (entry.isFile() && filter(fullPath)) {
      files.push(fullPath);
    }
  }
  return files;
}

function gitVisibleFiles(root) {
  const probe = spawnSync('git', ['-C', root, 'rev-parse', '--is-inside-work-tree'], {
    encoding: 'utf8',
  });
  if (probe.status !== 0 || probe.stdout.trim() !== 'true') {
    return null;
  }
  const listed = spawnSync('git', [
    '-C', root,
    'ls-files', '--cached', '--others', '--exclude-standard', '-z',
  ], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (listed.status !== 0) {
    return null;
  }
  const files = new Set();
  for (const rel of listed.stdout.split('\0')) {
    if (rel) {
      files.add(join(root, rel));
    }
  }
  return [...files].filter((file) => isRegularFile(file));
}

function pathEntry(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
}

function isRegularFile(path) {
  const entry = pathEntry(path);
  return entry !== null && entry.isFile();
}

function checkNoSymlinks(root, base, errors) {
  const entry = pathEntry(root);
  if (!entry) {
    return;
  }
  if (entry.isSymbolicLink()) {
    errors.push(`${displayPath(root, base)}: symbolic link is not allowed`);
    return;
  }
  if (!entry.isDirectory()) {
    return;
  }
  for (const child of readdirSync(root, { withFileTypes: true })) {
    const fullPath = join(root, child.name);
    const childEntry = pathEntry(fullPath);
    if (!childEntry) {
      continue;
    }
    if (childEntry.isSymbolicLink()) {
      errors.push(`${displayPath(fullPath, base)}: symbolic link is not allowed`);
    } else if (childEntry.isDirectory()) {
      checkNoSymlinks(fullPath, base, errors);
    }
  }
}

function stripCodeBlocks(text) {
  return text.replace(/```[\s\S]*?```/g, '');
}

function displayPath(file, base) {
  const rel = relative(base, file);
  return rel.startsWith('..') ? file : rel;
}

function checkLocalLinks(file, text, base, errors) {
  const clean = stripCodeBlocks(text);
  const linkPattern = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = linkPattern.exec(clean)) !== null) {
    let target = match[1].trim();
    if (!target || target.startsWith('http://') || target.startsWith('https://')
      || target.startsWith('mailto:') || target.startsWith('#')) {
      continue;
    }
    target = target.split('#')[0].split('?')[0];
    if (!target) {
      continue;
    }
    const resolved = resolve(dirname(file), target);
    if (!existsSync(resolved)) {
      errors.push(`${displayPath(file, base)}: broken local link "${target}"`);
    }
  }
}

function checkPlaceholders(file, text, allowed, base, errors, { stripFences = true } = {}) {
  const clean = stripFences ? stripCodeBlocks(text) : text;
  const placeholderPattern = /\{\{([A-Z0-9_]+)\}\}/g;
  let match;
  while ((match = placeholderPattern.exec(clean)) !== null) {
    if (!allowed.has(match[1])) {
      errors.push(`${displayPath(file, base)}: unresolved placeholder ${match[0]}`);
    }
  }
}

function checkSecrets(file, text, base, errors) {
  for (const pattern of SECRET_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(text)) {
      errors.push(`${displayPath(file, base)}: possible ${pattern.name}`);
    }
  }
}

function checkSkillFrontmatter(file, expectedName, base, errors) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') {
    errors.push(`${displayPath(file, base)}: missing YAML frontmatter`);
    return;
  }
  const closingIndex = lines.findIndex((line, index) => index > 0 && line === '---');
  if (closingIndex === -1) {
    errors.push(`${displayPath(file, base)}: missing closing YAML frontmatter delimiter`);
    return;
  }

  const fields = new Map();
  let index = 1;
  while (index < closingIndex) {
    const line = lines[index];
    if (!line.trim() || line.trim().startsWith('#')) {
      index += 1;
      continue;
    }
    if (/^\s/.test(line)) {
      errors.push(`${displayPath(file, base)}: invalid YAML frontmatter indentation`);
      index += 1;
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (!match) {
      errors.push(`${displayPath(file, base)}: invalid YAML frontmatter line`);
      index += 1;
      continue;
    }
    const key = match[1];
    const rawValue = (match[2] || '').trim();
    if (fields.has(key)) {
      errors.push(`${displayPath(file, base)}: duplicate frontmatter field "${key}"`);
      index += 1;
      continue;
    }

    if (/^[|>][+-]?$/.test(rawValue)) {
      const blockLines = [];
      let nextIndex = index + 1;
      while (nextIndex < closingIndex
        && (!lines[nextIndex].trim() || /^\s+/.test(lines[nextIndex]))) {
        blockLines.push(lines[nextIndex].trim());
        nextIndex += 1;
      }
      const content = blockLines.join('\n').trim();
      if (!content) {
        if (key === 'description') {
          errors.push(`${displayPath(file, base)}: frontmatter description is required`);
        } else {
          errors.push(`${displayPath(file, base)}: frontmatter field "${key}" is empty`);
        }
      } else {
        fields.set(key, content);
      }
      index = nextIndex;
      continue;
    }

    if (/^[\[{&*!@`%]/.test(rawValue) || /^-\s/.test(rawValue)) {
      errors.push(`${displayPath(file, base)}: invalid YAML frontmatter value for "${key}"`);
      index += 1;
      continue;
    }

    let value = rawValue;
    if (value.startsWith('"')) {
      if (value.length < 2 || !value.endsWith('"')) {
        errors.push(`${displayPath(file, base)}: invalid YAML frontmatter value for "${key}"`);
        index += 1;
        continue;
      }
      value = value.slice(1, -1).trim();
    } else if (value.startsWith("'")) {
      if (value.length < 2 || !value.endsWith("'")) {
        errors.push(`${displayPath(file, base)}: invalid YAML frontmatter value for "${key}"`);
        index += 1;
        continue;
      }
      value = value.slice(1, -1).trim();
    }
    fields.set(key, value);
    index += 1;

    if (!rawValue) {
      while (index < closingIndex
        && (!lines[index].trim() || /^\s+/.test(lines[index]))) {
        const nested = lines[index].trim();
        if (nested && !nested.startsWith('#')
          && !/^[A-Za-z0-9_-]+:\s*\S.*$/.test(nested)) {
          errors.push(`${displayPath(file, base)}: invalid nested YAML frontmatter line`);
        }
        index += 1;
      }
    }
  }

  if (fields.get('name') !== expectedName) {
    errors.push(`${displayPath(file, base)}: frontmatter name must be "${expectedName}"`);
  }
  const description = fields.get('description');
  if (!description || description === '|' || description === '>') {
    errors.push(`${displayPath(file, base)}: frontmatter description is required`);
  }
}

function validateScaffold() {
  const errors = [];
  for (const rel of REQUIRED_SCAFFOLD_FILES) {
    const entry = pathEntry(join(ROOT, rel));
    if (!entry) {
      errors.push(`missing required file: ${rel}`);
    } else if (!entry.isFile()) {
      errors.push(`required path is not a regular file: ${rel}`);
    }
  }
  for (const rel of REQUIRED_SCAFFOLD_DIRS) {
    const entry = pathEntry(join(ROOT, rel));
    if (!entry) {
      errors.push(`missing required directory: ${rel}`);
    } else if (!entry.isDirectory()) {
      errors.push(`required path is not a directory: ${rel}`);
    } else {
      const markdown = walkFiles(join(ROOT, rel), ROOT, (file) => file.endsWith('.md'));
      if (markdown.length === 0) {
        errors.push(`required directory contains no Markdown files: ${rel}`);
      }
    }
  }

  const packagePath = join(ROOT, 'package.json');
  if (isRegularFile(packagePath)) {
    try {
      const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
      if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
        errors.push('package.json: dependencies must stay empty');
      }
      if (pkg.devDependencies && Object.keys(pkg.devDependencies).length > 0) {
        errors.push('package.json: devDependencies must stay empty');
      }
      for (const script of ['test', 'validate', 'verify']) {
        if (!pkg.scripts || typeof pkg.scripts[script] !== 'string') {
          errors.push(`package.json: missing script "${script}"`);
        }
      }
    } catch (error) {
      errors.push(`package.json: invalid JSON (${error.message})`);
    }
  }

  const profilePath = join(ROOT, 'profile.example.json');
  if (isRegularFile(profilePath)) {
    try {
      const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
      normalizeProfile(profile);
      if (!isValidDate(profile.initializedAt)) {
        errors.push('profile.example.json: "initializedAt" must be a valid YYYY-MM-DD date');
      }
    } catch (error) {
      const detail = error instanceof SyntaxError ? `invalid JSON (${error.message})` : error.message;
      errors.push(`profile.example.json: ${detail}`);
    }
  }

  const skillPath = join(ROOT, 'skills', 'owner-mode', 'SKILL.md');
  if (isRegularFile(skillPath)) {
    checkSkillFrontmatter(skillPath, 'owner-mode', ROOT, errors);
  }

  const verifySkillPath = join(ROOT, 'skills', 'verify-owner-agent-scaffold', 'SKILL.md');
  if (isRegularFile(verifySkillPath)) {
    checkSkillFrontmatter(verifySkillPath, 'verify-owner-agent-scaffold', ROOT, errors);
  }

  checkNoSymlinks(join(ROOT, 'skills'), ROOT, errors);

  const allFiles = gitVisibleFiles(ROOT) || walkFiles(ROOT, ROOT);
  for (const file of allFiles) {
    const rel = relative(ROOT, file).split(sep).join('/');
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, ROOT, errors);
    if (!rel.endsWith('.md')) {
      continue;
    }
    checkLocalLinks(file, text, ROOT, errors);
    if (rel.startsWith('skills/owner-mode/assets/templates/')) {
      continue;
    }
    const allowed = rel === 'adapters/generic/OWNER_AGENT.template.md'
      || rel === 'adapters/orca/SOUL.template.md'
      ? KNOWN_PLACEHOLDERS
      : new Set();
    checkPlaceholders(file, text, allowed, ROOT, errors);
  }

  return { errors, stats: { files: allFiles.length } };
}

function validateTarget(targetArg) {
  const target = resolve(targetArg);
  const errors = [];
  const targetEntry = pathEntry(target);
  if (!targetEntry || !targetEntry.isDirectory()) {
    return { errors: [`target is not a directory: ${target}`], stats: { files: 0 } };
  }
  checkNoSymlinks(join(target, 'skills'), target, errors);

  const sourceSkillDir = join(ROOT, 'skills', 'owner-mode');
  const sourceSkillFiles = walkFiles(sourceSkillDir, sourceSkillDir);
  for (const sourceFile of sourceSkillFiles) {
    const rel = relative(sourceSkillDir, sourceFile);
    const destination = join(target, 'skills', 'owner-mode', rel);
    const displayRel = rel.split(sep).join('/');
    const destinationEntry = pathEntry(destination);
    if (!destinationEntry) {
      errors.push(`missing required file: skills/owner-mode/${displayRel}`);
    } else if (!destinationEntry.isFile()) {
      errors.push(`required path is not a regular file: skills/owner-mode/${displayRel}`);
    }
  }

  const memoryEntry = pathEntry(join(target, 'MEMORY.md'));
  if (!memoryEntry) {
    errors.push('missing required file: MEMORY.md');
  } else if (!memoryEntry.isFile()) {
    errors.push('required path is not a regular file: MEMORY.md');
  }

  const existingEntrypoints = ['OWNER_AGENT.md', 'SOUL.md']
    .filter((name) => pathEntry(join(target, name)));
  if (existingEntrypoints.length === 0) {
    errors.push('missing generated entrypoint: OWNER_AGENT.md or SOUL.md');
  } else if (existingEntrypoints.length > 1) {
    errors.push(`conflicting generated entrypoints: ${existingEntrypoints.join(' and ')}`);
  }
  for (const name of existingEntrypoints) {
    if (!isRegularFile(join(target, name))) {
      errors.push(`generated entrypoint is not a regular file: ${name}`);
    }
  }

  const generatedFiles = ['OWNER_AGENT.md', 'SOUL.md', 'MEMORY.md']
    .map((name) => join(target, name))
    .filter((file) => isRegularFile(file));
  for (const file of generatedFiles) {
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, target, errors);
    checkLocalLinks(file, text, target, errors);
    checkPlaceholders(file, text, new Set(), target, errors, { stripFences: false });
  }

  const skillDir = join(target, 'skills', 'owner-mode');
  const targetSkillPath = join(skillDir, 'SKILL.md');
  if (isRegularFile(targetSkillPath)) {
    checkSkillFrontmatter(targetSkillPath, 'owner-mode', target, errors);
  }

  const skillFiles = walkFiles(skillDir, target);
  for (const file of skillFiles) {
    const rel = relative(target, file).split(sep).join('/');
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, target, errors);
    if (!rel.endsWith('.md')) {
      continue;
    }
    checkLocalLinks(file, text, target, errors);
    if (!rel.startsWith('skills/owner-mode/assets/templates/')) {
      checkPlaceholders(file, text, new Set(), target, errors, { stripFences: false });
    }
  }

  return { errors, stats: { files: generatedFiles.length + skillFiles.length } };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }
  const result = args.target ? validateTarget(args.target) : validateScaffold();
  if (result.errors.length > 0) {
    console.error(`Validation failed with ${result.errors.length} error(s):`);
    for (const error of result.errors) {
      console.error(`- ${error}`);
    }
    process.exit(1);
  }
  const scope = args.target ? 'Target' : 'Scaffold';
  console.log(`${scope} validation passed: ${result.stats.files} file(s) checked.`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
