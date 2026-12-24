#!/usr/bin/env node
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADAPTERS, isValidDate, normalizeProfile } from './profile.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const SKILL_SOURCE = join(ROOT, 'skills', 'owner-mode');
const GENERIC_TEMPLATE = join(ROOT, 'adapters', 'generic', 'OWNER_AGENT.template.md');
const ORCA_TEMPLATE = join(ROOT, 'adapters', 'orca', 'SOUL.template.md');

function usage() {
  return `Usage:
  node scripts/init.mjs --profile <profile.json> --target <directory> [options]

Options:
  --adapter <generic|orca>  Output adapter. Defaults to profile.adapter or generic.
  --date <YYYY-MM-DD>       Initialization date. Defaults to profile.initializedAt or today.
  --dry-run                 Print planned files without writing.
  --force                   Overwrite existing scaffold-owned files.
  --help                    Show this help.

The Orca adapter writes SOUL.md, MEMORY.md, and skills/owner-mode/.
It never touches AGENTS.md, CLAUDE.md, or bot.json.`;
}

function parseArgs(argv) {
  const args = { force: false, dryRun: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--force') {
      args.force = true;
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--profile' || arg === '--target' || arg === '--adapter' || arg === '--date') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error(`Missing value for ${arg}`);
      }
      args[arg.slice(2)] = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function loadProfile(profilePath) {
  const resolved = resolve(profilePath);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(resolved, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read profile ${resolved}: ${error.message}`);
  }
  return normalizeProfile(parsed);
}

function renderTemplate(text, profile, date) {
  const values = {
    AGENT_NAME: profile.agentName,
    AGENT_SLUG: profile.slug,
    MISSION: profile.mission,
    PRODUCTS: profile.products.map((item) => `- ${item}`).join('\n'),
    REPORTING: profile.reporting,
    BOUNDARIES: profile.boundaries.map((item) => `- ${item}`).join('\n'),
    INIT_DATE: date,
    SCAFFOLD_VERSION: PACKAGE.version,
  };
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key) => {
    if (!(key in values)) {
      throw new Error(`Unknown placeholder ${match}`);
    }
    return values[key];
  });
}

function memorySeed(profile, date) {
  return renderTemplate(
    '# Memory\n\n'
      + 'One line per durable fact, newest first. Store decisions, constraints, outcomes, and lessons. '
      + 'Never store secrets or private data.\n\n'
      + '- {{INIT_DATE}} Initialized from owner-agent-scaffold v{{SCAFFOLD_VERSION}}. '
      + 'Mission: {{MISSION}}\n',
    profile,
    date,
  );
}

function walkFiles(dir, base = dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath, base));
    } else if (entry.isFile()) {
      files.push({ source: fullPath, relative: relative(base, fullPath) });
    }
  }
  return files;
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

function resolveTarget(targetArg) {
  const lexicalTarget = resolve(targetArg);
  const existingTarget = pathEntry(lexicalTarget);
  if (existingTarget) {
    if (existingTarget.isSymbolicLink()) {
      throw new Error(`Target must not be a symbolic link: ${lexicalTarget}`);
    }
    if (!existingTarget.isDirectory()) {
      throw new Error(`Target exists and is not a directory: ${lexicalTarget}`);
    }
    return realpathSync(lexicalTarget);
  }

  let cursor = lexicalTarget;
  const missingParts = [];
  while (!pathEntry(cursor)) {
    const parent = dirname(cursor);
    if (parent === cursor) {
      throw new Error(`Could not resolve a parent directory for target: ${lexicalTarget}`);
    }
    missingParts.unshift(relative(parent, cursor));
    cursor = parent;
  }

  const existingAncestor = pathEntry(cursor);
  if (existingAncestor.isSymbolicLink() || !existingAncestor.isDirectory()) {
    const canonicalAncestor = realpathSync(cursor);
    if (!lstatSync(canonicalAncestor).isDirectory()) {
      throw new Error(`Target parent is not a directory: ${cursor}`);
    }
    return join(canonicalAncestor, ...missingParts);
  }
  return join(realpathSync(cursor), ...missingParts);
}

function assertSafeDestination(targetRoot, destination) {
  const rel = relative(targetRoot, destination);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`Refusing to write outside target: ${destination}`);
  }

  let current = targetRoot;
  const components = rel.split(sep).filter(Boolean);
  for (const component of components) {
    current = join(current, component);
    const entry = pathEntry(current);
    if (!entry) {
      return;
    }
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to write through symbolic link: ${relative(targetRoot, current)}`);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }
  if (!args.profile) {
    throw new Error('Missing required argument --profile');
  }
  if (!args.target) {
    throw new Error('Missing required argument --target');
  }

  const profile = loadProfile(args.profile);
  const adapter = args.adapter || profile.adapter;
  if (!ADAPTERS.has(adapter)) {
    throw new Error('Argument --adapter must be "generic" or "orca".');
  }

  const date = args.date || profile.initializedAt || new Date().toISOString().slice(0, 10);
  if (!isValidDate(date)) {
    throw new Error('Initialization date must be a valid YYYY-MM-DD date.');
  }

  const target = resolveTarget(args.target);
  const oppositeEntrypoint = adapter === 'generic' ? 'SOUL.md' : 'OWNER_AGENT.md';
  if (pathEntry(join(target, oppositeEntrypoint))) {
    throw new Error(`Refusing to mix adapters: target already contains ${oppositeEntrypoint}. Remove it or choose the matching adapter.`);
  }

  const operations = [];
  const skipped = [];

  function planWrite(relPath, content) {
    const path = join(target, relPath);
    assertSafeDestination(target, path);
    const existing = pathEntry(path);
    if (existing) {
      if (!existing.isFile()) {
        throw new Error(`Refusing to overwrite non-regular path: ${relative(target, path)}`);
      }
      if (!args.force) {
        skipped.push(path);
        return;
      }
    }
    operations.push({ type: 'write', path, content });
  }

  function planCopyDirectory(sourceDir, targetDir) {
    for (const file of walkFiles(sourceDir)) {
      const destination = join(targetDir, file.relative);
      assertSafeDestination(target, destination);
      const existing = pathEntry(destination);
      if (existing) {
        if (!existing.isFile()) {
          throw new Error(`Refusing to overwrite non-regular path: ${relative(target, destination)}`);
        }
        if (!args.force) {
          skipped.push(destination);
          continue;
        }
      }
      operations.push({ type: 'copy', source: file.source, path: destination });
    }
  }

  planCopyDirectory(SKILL_SOURCE, join(target, 'skills', 'owner-mode'));

  if (adapter === 'generic') {
    const template = readFileSync(GENERIC_TEMPLATE, 'utf8');
    planWrite('OWNER_AGENT.md', renderTemplate(template, profile, date));
  } else {
    const template = readFileSync(ORCA_TEMPLATE, 'utf8');
    planWrite('SOUL.md', renderTemplate(template, profile, date));
  }

  planWrite('MEMORY.md', memorySeed(profile, date));

  if (args.dryRun) {
    console.log(`Dry run: ${operations.length} file(s) would be written, ${skipped.length} existing file(s) skipped.`);
    for (const operation of operations) {
      console.log(`${operation.type === 'write' ? 'write' : 'copy'} ${relative(target, operation.path)}`);
    }
    return;
  }

  mkdirSync(target, { recursive: true });
  for (const operation of operations) {
    assertSafeDestination(target, operation.path);
    mkdirSync(dirname(operation.path), { recursive: true });
    if (operation.type === 'write') {
      writeFileSync(operation.path, operation.content, 'utf8');
    } else {
      copyFileSync(operation.source, operation.path);
    }
  }

  console.log('Owner agent scaffold initialized.');
  console.log(`Target: ${target}`);
  console.log(`Adapter: ${adapter}`);
  console.log(`Written: ${operations.length} file(s)`);
  console.log(`Skipped: ${skipped.length} existing file(s)`);
  if (skipped.length > 0) {
    console.log('Skipped files:');
    for (const path of skipped) {
      console.log(`- ${relative(target, path)}`);
    }
  }
  console.log(`Next: node scripts/validate.mjs --target ${JSON.stringify(target)}`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
