#!/usr/bin/env node
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const SKILL_SOURCE = join(ROOT, 'skills', 'owner-mode');
const GENERIC_TEMPLATE = join(ROOT, 'adapters', 'generic', 'OWNER_AGENT.template.md');
const ORCA_TEMPLATE = join(ROOT, 'adapters', 'orca', 'SOUL.template.md');
const ADAPTERS = new Set(['generic', 'orca']);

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

function normalizeProfile(profile) {
  const requiredStrings = ['agentName', 'slug', 'mission'];
  for (const key of requiredStrings) {
    if (typeof profile[key] !== 'string' || !profile[key].trim()) {
      throw new Error(`Profile field "${key}" must be a non-empty string.`);
    }
  }
  if (!Array.isArray(profile.products) || profile.products.length === 0) {
    throw new Error('Profile field "products" must be a non-empty array of strings.');
  }
  if (profile.products.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error('Every entry in "products" must be a non-empty string.');
  }

  const reporting = typeof profile.reporting === 'string' && profile.reporting.trim()
    ? profile.reporting.trim()
    : 'Report outcomes, evidence, decisions, and blockers to the human owner. Keep updates short and verifiable.';

  const defaultBoundaries = [
    "Use the project's clean public identity in all public artifacts.",
    'Never store secrets, private data, or internal paths in memory or public files.',
    'Human approval is required for irreversible, public, or high-risk actions.',
  ];
  const boundaries = Array.isArray(profile.boundaries) && profile.boundaries.length > 0
    && profile.boundaries.every((item) => typeof item === 'string' && item.trim())
    ? profile.boundaries.map((item) => item.trim())
    : defaultBoundaries;

  const adapter = typeof profile.adapter === 'string' ? profile.adapter : 'generic';
  if (!ADAPTERS.has(adapter)) {
    throw new Error('Profile field "adapter" must be "generic" or "orca".');
  }

  return {
    ...profile,
    agentName: profile.agentName.trim(),
    slug: profile.slug.trim(),
    mission: profile.mission.trim(),
    products: profile.products.map((item) => item.trim()),
    reporting,
    boundaries,
    adapter,
  };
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Initialization date must use YYYY-MM-DD.');
  }

  const target = resolve(args.target);
  if (existsSync(target) && !statSync(target).isDirectory()) {
    throw new Error(`Target exists and is not a directory: ${target}`);
  }

  const operations = [];
  const skipped = [];

  function planWrite(path, content) {
    if (existsSync(path) && !args.force) {
      skipped.push(path);
      return;
    }
    operations.push({ type: 'write', path, content });
  }

  function planCopyDirectory(sourceDir, targetDir) {
    for (const file of walkFiles(sourceDir)) {
      const destination = join(targetDir, file.relative);
      if (existsSync(destination) && !args.force) {
        skipped.push(destination);
        continue;
      }
      operations.push({ type: 'copy', source: file.source, path: destination });
    }
  }

  planCopyDirectory(SKILL_SOURCE, join(target, 'skills', 'owner-mode'));

  if (adapter === 'generic') {
    const template = readFileSync(GENERIC_TEMPLATE, 'utf8');
    planWrite(join(target, 'OWNER_AGENT.md'), renderTemplate(template, profile, date));
  } else {
    const template = readFileSync(ORCA_TEMPLATE, 'utf8');
    planWrite(join(target, 'SOUL.md'), renderTemplate(template, profile, date));
  }

  planWrite(join(target, 'MEMORY.md'), memorySeed(profile, date));

  if (args.dryRun) {
    console.log(`Dry run: ${operations.length} file(s) would be written, ${skipped.length} existing file(s) skipped.`);
    for (const operation of operations) {
      console.log(`${operation.type === 'write' ? 'write' : 'copy'} ${relative(target, operation.path)}`);
    }
    return;
  }

  mkdirSync(target, { recursive: true });
  for (const operation of operations) {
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
