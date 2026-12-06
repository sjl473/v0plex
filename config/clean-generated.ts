#!/usr/bin/env tsx
/** Clean only the generated paths explicitly marked in .dockerignore. */
import fs from 'node:fs';
import path from 'node:path';

type CleanSection = 'CATEGORY' | 'INTERMEDIATES' | 'OUTPUT';

export interface CleanGeneratedOptions {
  /** Also remove paths from CLEAN_OUTPUT, not just CLEAN_INTERMEDIATES. */
  includeOutput?: boolean;
}

function readCleanPaths(projectRoot: string, section: CleanSection): string[] {
  const begin = `# CLEAN_${section}_BEGIN`;
  const end = `# CLEAN_${section}_END`;
  const lines = fs.readFileSync(path.join(projectRoot, '.dockerignore'), 'utf-8').split(/\r?\n/);
  const startIndex = lines.indexOf(begin);
  const endIndex = lines.indexOf(end);

  if (startIndex < 0 || endIndex <= startIndex) {
    throw new Error(`[clean] Missing ${begin} / ${end} in .dockerignore.`);
  }

  const root = path.resolve(projectRoot);
  const targets = lines.slice(startIndex + 1, endIndex)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => {
      if (line.startsWith('!') || line.includes('*')) {
        throw new Error(`[clean] Unsupported cleanup pattern in ${section}: ${line}`);
      }
      const relativePath = line.replace(/^\/+/, '');
      const absolutePath = path.resolve(root, relativePath);
      if (absolutePath === root || !absolutePath.startsWith(`${root}${path.sep}`)) {
        throw new Error(`[clean] Unsafe cleanup path in ${section}: ${line}`);
      }
      return relativePath;
    });

  return [...new Set(targets)];
}

export function cleanGeneratedSection(projectRoot: string, section: CleanSection): void {
  for (const relativePath of readCleanPaths(projectRoot, section)) {
    fs.rmSync(path.join(projectRoot, relativePath), { recursive: true, force: true });
  }
}

export function cleanGeneratedArtifacts(
  projectRoot: string,
  options: CleanGeneratedOptions = {},
): void {
  cleanGeneratedSection(projectRoot, 'INTERMEDIATES');
  if (options.includeOutput) cleanGeneratedSection(projectRoot, 'OUTPUT');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const projectRoot = path.resolve(__dirname, '..');
  const includeOutput = process.argv.includes('--output');
  cleanGeneratedArtifacts(projectRoot, { includeOutput });
  console.log(`[clean] Removed generated ${includeOutput ? 'intermediates and static output' : 'intermediates'}.`);
}
