#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_NAMES = [
  '01-intake-brief.md',
  '02-design-l1.md',
  '03-design-l2.md',
  '04-design-l3.md',
  '05-worker-brief.md',
  '06-checker-brief.md',
  '07-evidence-report.md',
  '08-rule-enforcement-map.md',
  '09-retrospective.md',
  '10-verification-skill.md',
  '11-measurement-plan.md',
];
const REQUIRED_SCAFFOLD_FILES = [
  'README.md',
  'README.zh-CN.md',
  'LICENSE',
  'package.json',
  'profile.example.json',
  'skills/owner-mode/SKILL.md',
  'skills/owner-mode/references/owner-agent.md',
  'skills/owner-mode/references/playbooks.md',
  'skills/owner-mode/references/checklists.md',
  'adapters/README.md',
  'adapters/generic/AGENTS.snippet.md',
  'adapters/generic/OWNER_AGENT.template.md',
  'adapters/orca/README.md',
  'adapters/orca/SOUL.template.md',
  'docs/design-notes.md',
  'scripts/init.mjs',
  'scripts/validate.mjs',
  'tests/init.test.mjs',
  '.github/workflows/ci.yml',
  ...TEMPLATE_NAMES.map((name) => `skills/owner-mode/assets/templates/${name}`),
];
const REQUIRED_TARGET_FILES = [
  'MEMORY.md',
  'skills/owner-mode/SKILL.md',
  'skills/owner-mode/references/owner-agent.md',
  'skills/owner-mode/references/playbooks.md',
  'skills/owner-mode/references/checklists.md',
  ...TEMPLATE_NAMES.map((name) => `skills/owner-mode/assets/templates/${name}`),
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
  { name: 'absolute user path', regex: /\/Users\/[A-Za-z0-9._-]+/g },
  { name: 'GitHub token', regex: /ghp_[A-Za-z0-9]{20,}/g },
  { name: 'GitHub fine-grained token', regex: /github_pat_[A-Za-z0-9_]{20,}/g },
  { name: 'OpenAI-style key', regex: /sk-[A-Za-z0-9]{20,}/g },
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

function checkPlaceholders(file, text, allowed, base, errors) {
  const clean = stripCodeBlocks(text);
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

function checkSkillFrontmatter(file, errors) {
  const text = readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    errors.push(`${displayPath(file, ROOT)}: missing YAML frontmatter`);
    return;
  }
  const frontmatter = match[1];
  if (!/^name:\s*owner-mode\s*$/m.test(frontmatter)) {
    errors.push(`${displayPath(file, ROOT)}: frontmatter name must be "owner-mode"`);
  }
  if (!/^description:\s*\S+/m.test(frontmatter)) {
    errors.push(`${displayPath(file, ROOT)}: frontmatter description is required`);
  }
}

function validateScaffold() {
  const errors = [];
  for (const rel of REQUIRED_SCAFFOLD_FILES) {
    if (!existsSync(join(ROOT, rel))) {
      errors.push(`missing required file: ${rel}`);
    }
  }

  const packagePath = join(ROOT, 'package.json');
  if (existsSync(packagePath)) {
    try {
      const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
      if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
        errors.push('package.json: dependencies must stay empty');
      }
      if (pkg.devDependencies && Object.keys(pkg.devDependencies).length > 0) {
        errors.push('package.json: devDependencies must stay empty');
      }
    } catch (error) {
      errors.push(`package.json: invalid JSON (${error.message})`);
    }
  }

  const profilePath = join(ROOT, 'profile.example.json');
  if (existsSync(profilePath)) {
    try {
      const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
      for (const key of ['agentName', 'slug', 'mission', 'reporting']) {
        if (typeof profile[key] !== 'string' || !profile[key].trim()) {
          errors.push(`profile.example.json: "${key}" must be a non-empty string`);
        }
      }
      if (!Array.isArray(profile.products) || profile.products.length === 0) {
        errors.push('profile.example.json: "products" must be a non-empty array');
      }
      if (!Array.isArray(profile.boundaries) || profile.boundaries.length === 0) {
        errors.push('profile.example.json: "boundaries" must be a non-empty array');
      }
    } catch (error) {
      errors.push(`profile.example.json: invalid JSON (${error.message})`);
    }
  }

  const skillPath = join(ROOT, 'skills', 'owner-mode', 'SKILL.md');
  if (existsSync(skillPath)) {
    checkSkillFrontmatter(skillPath, errors);
  }

  const templateDir = join(ROOT, 'skills', 'owner-mode', 'assets', 'templates');
  if (existsSync(templateDir)) {
    const templates = readdirSync(templateDir).filter((name) => name.endsWith('.md'));
    if (templates.length < TEMPLATE_NAMES.length) {
      errors.push(`expected at least ${TEMPLATE_NAMES.length} templates, found ${templates.length}`);
    }
  }

  const markdownFiles = walkFiles(ROOT, ROOT, (file) => file.endsWith('.md'));
  for (const file of markdownFiles) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, ROOT, errors);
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

  const checkedFiles = new Set([
    ...markdownFiles,
    ...REQUIRED_SCAFFOLD_FILES.map((rel) => join(ROOT, rel)),
  ]);
  return { errors, stats: { files: checkedFiles.size } };
}

function validateTarget(targetArg) {
  const target = resolve(targetArg);
  const errors = [];
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    return { errors: [`target is not a directory: ${target}`], stats: { files: 0 } };
  }

  for (const rel of REQUIRED_TARGET_FILES) {
    if (!existsSync(join(target, rel))) {
      errors.push(`missing required file: ${rel}`);
    }
  }
  if (!existsSync(join(target, 'OWNER_AGENT.md')) && !existsSync(join(target, 'SOUL.md'))) {
    errors.push('missing generated entrypoint: OWNER_AGENT.md or SOUL.md');
  }

  const generatedFiles = ['OWNER_AGENT.md', 'SOUL.md', 'MEMORY.md']
    .map((name) => join(target, name))
    .filter((file) => existsSync(file));
  for (const file of generatedFiles) {
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, target, errors);
    checkPlaceholders(file, text, new Set(), target, errors);
  }

  const skillDir = join(target, 'skills', 'owner-mode');
  const skillFiles = walkFiles(skillDir, target, (file) => file.endsWith('.md'));
  for (const file of skillFiles) {
    const rel = relative(target, file);
    const text = readFileSync(file, 'utf8');
    checkSecrets(file, text, target, errors);
    checkLocalLinks(file, text, target, errors);
    if (!rel.startsWith('skills/owner-mode/assets/templates/')) {
      checkPlaceholders(file, text, new Set(), target, errors);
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
