/**
 * ============================================================================
 * 4-setup-pandoc-env.ts - System-level pandoc + typst toolchain resolver
 * ============================================================================
 *
 * MODIFIED: Removed venv-creation / pypandoc-download / typst-download logic.
 * Now resolves all tools from the container's pre-provisioned environment:
 *
 *   python  -> container venv at /workspace/.venv-pandoc/bin/python
 *              (created by docker/install.sh, NOT by this script)
 *   pandoc  -> system pandoc (apk pandoc-cli, no pypandoc.download_pandoc())
 *   typst   -> system typst (apk typst, no GitHub download)
 *
 * `ensurePandocEnv(projectRoot)` keeps the same signature/return type for
 * backward compatibility with 6-generate-downloads.ts, but no longer creates
 * any venv or downloads any binary.
 * ============================================================================
 */

import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';

export interface PandocEnv {
  python: string;
  typst: string;
  venvRoot: string;
}

function which(cmd: string): string | null {
  try {
    return execSync(`command -v ${cmd}`, { stdio: 'pipe' }).toString().trim();
  } catch {
    return null;
  }
}

/**
 * Resolve the python interpreter.
 *
 * Priority:
 *   1. Container venv (/workspace/.venv-pandoc/bin/python) — provisioned by
 *      docker/install.sh, contains pypandoc/certifi/python-docx.
 *   2. System python3 (fallback for non-container environments).
 *
 * No venv is ever created by this function.
 */
function resolvePython(): string {
  const containerVenv = '/workspace/.venv-pandoc/bin/python';
  if (fs.existsSync(containerVenv)) {
    console.log(`[setup-pandoc-env] Using container venv python: ${containerVenv}`);
    return containerVenv;
  }
  const py = which('python3');
  if (!py) {
    throw new Error('[setup-pandoc-env] python3 not found on PATH');
  }
  console.log(`[setup-pandoc-env] Using system python: ${py}`);
  return py;
}

/**
 * Resolve the system typst binary. No download fallback.
 */
function resolveTypst(): string {
  const typst = which('typst');
  if (!typst) {
    throw new Error('[setup-pandoc-env] typst not found on PATH');
  }
  console.log(`[setup-pandoc-env] Using system typst: ${typst}`);
  return typst;
}

export function ensurePandocEnv(projectRoot: string): PandocEnv {
  const python = resolvePython();
  const typst = resolveTypst();
  return { python, typst, venvRoot: '' };
}

if (require.main === module) {
  const projectRoot = path.resolve(__dirname, '..');
  const env = ensurePandocEnv(projectRoot);
  console.log('[setup-pandoc-env] Ready:');
  console.log('  python:', env.python);
  console.log('  typst: ', env.typst);
}
