import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { cleanGeneratedArtifacts } from '../../config/clean-generated';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'v0plex-clean-'));
  fs.copyFileSync(path.resolve(__dirname, '../../.dockerignore'), path.join(root, '.dockerignore'));
  const files = [
    '.env',
    'app/layout.tsx',
    'app/page/example/page.tsx',
    'public/vmdjson/site-data.json',
    'frontpage/src/data/index.d.ts',
    'frontpage/src/data/articles.json',
    'frontpage/dist/index.html',
    'content-repository/v0plex.yaml',
    'dev/content/manuals/article.md',
    'dev/manuals/assets/manuals.md',
    'gh-page-output/index.html',
    'vmd-archive.zip',
    '.next/cache/cache.json',
    '.cache/build/out.json',
    'tsconfig.tsbuildinfo',
  ];
  for (const file of files) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file);
  }
  return root;
}

test('intermediate cleanup preserves sources, local env, and successful static output', () => {
  const root = fixture();
  try {
    cleanGeneratedArtifacts(root);
    assert.equal(fs.existsSync(path.join(root, 'app/page')), false);
    assert.equal(fs.existsSync(path.join(root, 'frontpage/dist')), false);
    assert.equal(fs.existsSync(path.join(root, 'frontpage/src/data/articles.json')), false);
    assert.equal(fs.existsSync(path.join(root, 'dev')), false);
    assert.equal(fs.existsSync(path.join(root, '.next')), false);
    assert.equal(fs.existsSync(path.join(root, '.cache')), false);
    assert.equal(fs.existsSync(path.join(root, 'tsconfig.tsbuildinfo')), false);

    assert.equal(fs.existsSync(path.join(root, 'gh-page-output/index.html')), true);
    assert.equal(fs.existsSync(path.join(root, 'vmd-archive.zip')), true);
    assert.equal(fs.existsSync(path.join(root, '.env')), true);
    assert.equal(fs.existsSync(path.join(root, 'app/layout.tsx')), true);
    assert.equal(fs.existsSync(path.join(root, 'frontpage/src/data/index.d.ts')), true);
    assert.equal(fs.existsSync(path.join(root, 'content-repository/v0plex.yaml')), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('full cleanup also removes the static output after it has been used', () => {
  const root = fixture();
  try {
    cleanGeneratedArtifacts(root, { includeOutput: true });
    assert.equal(fs.existsSync(path.join(root, 'gh-page-output')), false);
    assert.equal(fs.existsSync(path.join(root, 'vmd-archive.zip')), false);
    assert.equal(fs.existsSync(path.join(root, 'dev')), false);
    assert.equal(fs.existsSync(path.join(root, '.env')), true);
    assert.equal(fs.existsSync(path.join(root, 'content-repository/v0plex.yaml')), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
