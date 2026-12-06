#!/usr/bin/env tsx
/** Remove build intermediates without touching source files, local .env files, or the external content repository. */
import fs from 'node:fs';
import path from 'node:path';

const INTERMEDIATE_PATHS = [
  '.next',
  '.cache',
  '.vmd-ir',
  '.vmd-cache',
  'out',
  'dev',
  'app/page',
  'app/page.tsx',
  'public/vmdcode',
  'public/vmdimage',
  'public/vmdjson',
  'next-env.d.ts',
  'tsconfig.tsbuildinfo',
  'frontpage/.next',
  'frontpage/dist',
  'frontpage/out',
  'frontpage/next-env.d.ts',
  'frontpage/tsconfig.tsbuildinfo',
] as const;

const FRONTPAGE_DATA_FILES = [
  'articles.json',
  'categories.json',
  'category-names.json',
  'site-config.json',
  'tags.json',
] as const;

export interface CleanGeneratedOptions {
  /** Also remove gh-page-output. Used after preview or after a failed build. */
  includeOutput?: boolean;
}

export function cleanGeneratedArtifacts(
  projectRoot: string,
  options: CleanGeneratedOptions = {},
): void {
  const targets = [
    ...INTERMEDIATE_PATHS,
    ...FRONTPAGE_DATA_FILES.map(file => path.join('frontpage/src/data', file)),
  ];

  if (options.includeOutput) targets.push('gh-page-output');

  for (const relativePath of new Set(targets)) {
    fs.rmSync(path.join(projectRoot, relativePath), { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const projectRoot = path.resolve(__dirname, '..');
  const includeOutput = process.argv.includes('--output');
  cleanGeneratedArtifacts(projectRoot, { includeOutput });
  console.log(`[clean] Removed generated ${includeOutput ? 'intermediates and static output' : 'intermediates'}.`);
}
