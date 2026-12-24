#!/usr/bin/env node
import { readFileSync, realpathSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

function usage() {
  return `Usage:
  node check-evidence.mjs --report <file> [--repo <path>] [--head <ref>] [--allow-dirty] [--allow-nonzero-exit]

Checks that the evidence report has no unresolved placeholders, names a commit
that resolves to HEAD (or --head), verifies a clean working tree (ignoring the
report file itself, unless --allow-dirty), and records at least one passing
command row (unless --allow-nonzero-exit).`;
}

function parseArgs(argv) {
  const args = { help: false, allowDirty: false, allowNonzeroExit: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--allow-dirty') {
      args.allowDirty = true;
    } else if (arg === '--allow-nonzero-exit') {
      args.allowNonzeroExit = true;
    } else if (arg === '--report' || arg === '--repo' || arg === '--head') {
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

function runGit(cwd, args, { trim = true } = {}) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) {
    throw new Error(`Could not run git: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`git ${args.join(' ')} failed${detail ? `: ${detail}` : ''}`);
  }
  return trim ? result.stdout.trim() : result.stdout;
}

function dirtyEntriesExcludingReport(repoRoot, reportPath) {
  const raw = runGit(repoRoot, ['status', '--porcelain', '-z'], { trim: false });
  if (!raw) {
    return [];
  }
  const realRoot = realpathSync(repoRoot);
  const realReport = realpathSync(reportPath);
  const rel = relative(realRoot, realReport);
  const reportGitPath = !rel.startsWith('..') && rel !== ''
    ? rel.split(sep).join('/')
    : null;

  const tokens = raw.split('\0');
  const dirty = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const entry = tokens[index];
    if (!entry) {
      continue;
    }
    const status = entry.slice(0, 2);
    const path = entry.slice(3);
    let paths = [path];
    if (status.includes('R') || status.includes('C')) {
      const origPath = tokens[index + 1];
      index += 1;
      if (origPath) {
        paths = [origPath, path];
      }
    }
    if (reportGitPath && paths.every((item) => item === reportGitPath)) {
      continue;
    }
    dirty.push(`${status.trim() || status} ${path}`);
  }
  return dirty;
}

function commandRows(text) {
  const lines = text.split(/\r?\n/);
  let inSection = false;
  const rows = [];
  for (const line of lines) {
    if (/^##\s+Commands and outputs\s*$/i.test(line.trim())) {
      inSection = true;
      continue;
    }
    if (inSection && /^##\s+/.test(line.trim())) {
      break;
    }
    if (!inSection) {
      continue;
    }
    const match = line.match(/^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*$/);
    if (match && match[1].trim() && match[3].trim()) {
      rows.push({ command: match[1].trim(), exitCode: Number(match[2]), output: match[3].trim() });
    }
  }
  return rows;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }
  if (!args.report) {
    throw new Error('Missing required argument --report');
  }

  const reportPath = resolve(args.report);
  const report = readFileSync(reportPath, 'utf8');
  const unresolved = report.match(/\{\{[A-Z0-9_]+\}\}/);
  if (unresolved) {
    throw new Error(`Evidence report still contains placeholder ${unresolved[0]}.`);
  }

  const commitMatch = report.match(/^[-*]\s+Commit SHA:\s*`?([0-9a-fA-F]{7,40})`?\s*$/m);
  if (!commitMatch) {
    throw new Error('Evidence report is missing "- Commit SHA: <sha>".');
  }
  const reportedSha = commitMatch[1].toLowerCase();

  const rows = commandRows(report);
  if (rows.length === 0) {
    throw new Error('Evidence report needs at least one completed row in "## Commands and outputs" with command, exit code, and observed output.');
  }

  if (!args.allowNonzeroExit) {
    const failed = rows.filter((row) => row.exitCode !== 0);
    if (failed.length > 0) {
      const summary = failed.map((row) => `\`${row.command}\` (exit ${row.exitCode})`).join(', ');
      throw new Error(`Evidence report records non-zero exit code(s): ${summary}. Fix and re-run, or pass --allow-nonzero-exit when documenting an expected failure.`);
    }
  }

  const repo = resolve(args.repo || process.cwd());
  const repoRoot = runGit(repo, ['rev-parse', '--show-toplevel']);
  const headRef = args.head || 'HEAD';
  const expected = runGit(repoRoot, ['rev-parse', '--verify', `${headRef}^{commit}`]);
  const reported = runGit(repoRoot, ['rev-parse', '--verify', `${reportedSha}^{commit}`]);
  if (reported !== expected) {
    throw new Error(`Evidence commit ${reportedSha} resolves to ${reported}, but ${headRef} is ${expected}.`);
  }

  if (!args.allowDirty) {
    const dirty = dirtyEntriesExcludingReport(repoRoot, reportPath);
    if (dirty.length > 0) {
      throw new Error(`Working tree has uncommitted changes (${dirty.join(', ')}). Commit or clean before certifying evidence, or pass --allow-dirty.`);
    }
  }

  console.log(`Evidence check passed: commit ${reported} matches ${headRef}; ${rows.length} command row(s) recorded.`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
