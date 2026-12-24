#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

function usage() {
  return `Usage:
  node check-worker-scope.mjs --brief <file> --base <ref> [--head <ref>] [--repo <path>]

Compares the worker brief scope block with changed files from git.
Without --head, checks working tree and untracked files against --base.`;
}

function parseArgs(argv) {
  const args = { help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--brief' || arg === '--base' || arg === '--head' || arg === '--repo') {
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

function runGit(cwd, args) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) {
    throw new Error(`Could not run git: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`git ${args.join(' ')} failed${detail ? `: ${detail}` : ''}`);
  }
  return result.stdout;
}

function parseScope(text) {
  const startMarker = '<!-- scope:start -->';
  const endMarker = '<!-- scope:end -->';
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker, start + startMarker.length);
  if (start === -1 || end === -1) {
    throw new Error('Worker brief is missing the <!-- scope:start --> ... <!-- scope:end --> block.');
  }

  const patterns = [];
  for (const rawLine of text.slice(start + startMarker.length, end).split(/\r?\n/)) {
    const match = rawLine.match(/^\s*[-*]\s+(.+?)\s*$/);
    if (!match) {
      continue;
    }
    let value = match[1].trim();
    if ((value.startsWith('`') && value.endsWith('`'))
      || (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1).trim();
    }
    if (!value) {
      continue;
    }
    value = value.replaceAll('\\', '/').replace(/^\.\//, '');
    if (value.startsWith('/') || /^[A-Za-z]:/.test(value) || value.split('/').includes('..')) {
      throw new Error(`Scope path must stay repo-relative: ${value}`);
    }
    if (value.endsWith('/')) {
      throw new Error(`Scope directory "${value}" must use a glob such as "${value}**" instead of a trailing "/".`);
    }
    patterns.push(value);
  }

  if (patterns.length === 0) {
    throw new Error('Worker brief scope block contains no owned paths.');
  }
  return patterns;
}

function globToRegExp(pattern) {
  let source = '^';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*') {
      if (pattern[index + 1] === '*') {
        if (pattern[index + 2] === '/') {
          source += '(?:.*/)?';
          index += 2;
        } else {
          source += '.*';
          index += 1;
        }
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else if (/[\\^$.*+?()[\]{}|]/.test(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  return new RegExp(`${source}$`);
}

function gitFiles(repo, base, head) {
  const baseCommit = runGit(repo, ['rev-parse', '--verify', `${base}^{commit}`]).trim();
  const files = new Set();
  if (head) {
    const headCommit = runGit(repo, ['rev-parse', '--verify', `${head}^{commit}`]).trim();
    for (const file of runGit(repo, ['diff', '--name-only', '--no-renames', '-z', baseCommit, headCommit, '--']).split('\0')) {
      if (file) {
        files.add(file);
      }
    }
    return [...files];
  }

  for (const file of runGit(repo, ['diff', '--name-only', '--no-renames', '-z', baseCommit, '--']).split('\0')) {
    if (file) {
      files.add(file);
    }
  }
  for (const file of runGit(repo, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0')) {
    if (file) {
      files.add(file);
    }
  }
  return [...files].sort();
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }
  if (!args.brief) {
    throw new Error('Missing required argument --brief');
  }
  if (!args.base) {
    throw new Error('Missing required argument --base');
  }

  const repo = resolve(args.repo || process.cwd());
  const repoRoot = runGit(repo, ['rev-parse', '--show-toplevel']).trim();
  const patterns = parseScope(readFileSync(resolve(args.brief), 'utf8'));
  const matchers = patterns.map((pattern) => ({ pattern, regex: globToRegExp(pattern) }));
  const changed = gitFiles(repoRoot, args.base, args.head);
  const violations = changed.filter((file) => !matchers.some(({ regex }) => regex.test(file)));

  if (violations.length > 0) {
    console.error(`Worker scope check failed: ${violations.length} changed file(s) outside allowed scope:`);
    for (const file of violations) {
      console.error(`- ${file}`);
    }
    console.error('Allowed patterns:');
    for (const pattern of patterns) {
      console.error(`- ${pattern}`);
    }
    process.exit(1);
  }

  console.log(`Worker scope check passed: ${changed.length} changed file(s) within ${patterns.length} allowed pattern(s).`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
