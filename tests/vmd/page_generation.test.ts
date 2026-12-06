import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';
import { compileWithRemark } from '../../vmd_parser/remark_compiler';
import { generatePage } from '../../vmd_parser/page_generator';
import type { VmdUtil } from '../../vmd_parser/vmd_util';

const assets = {
  writeCodeFile() {},
  validateImageExists() {},
  processImageAndGetHash() { return null; }
} as unknown as VmdUtil;

test('Babel generates a valid server page, metadata, and escaped article metadata', () => {
  const compiled = compileWithRemark('# Hello **World** ${literal}\n\nBody.\n', { util: assets });
  assert.equal(compiled.title, 'Hello World ${literal}');

  const page = generatePage({
    content: compiled.html,
    title: compiled.title || '',
    createdAt: '2026-01-01',
    lastUpdatedAt: '2026-01-02',
    authors: [{
      name: 'Author "Quoted"',
      email: 'author@example.com',
      github: 'https://github.com/example'
    }],
    folderPath: 'guide',
    tags: ['tag"quoted'],
    categoryName: 'Documentation'
  });

  assert.ok(page.includes('title: "Hello World ${literal} | v0plex"'));
  assert.ok(page.includes('name: "Author \\"Quoted\\""'));
  assert.ok(page.includes('email: "author@example.com"'));
  assert.ok(page.includes('github: "https://github.com/example"'));
  assert.ok(page.includes('tag\\"quoted'));
  assert.ok(!page.includes('useEffect'));
  assert.ok(!page.includes('"use client"'));

  const h1 = page.indexOf('<H1vmd>');
  const metadata = page.indexOf('v0plex-article-meta');
  assert.ok(h1 >= 0 && metadata > h1);

  const source = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.deepEqual((source as any).parseDiagnostics, []);
});

test('Mermaid code remains a multiline JavaScript string in generated TSX', () => {
  const compiled = compileWithRemark('```mermaid\nflowchart TD\n  A[Start] --> B[Finish]\n```\n', { util: assets });
  const page = generatePage({
    content: compiled.html,
    title: 'Diagram',
    createdAt: '2026-01-01',
    lastUpdatedAt: '2026-01-02',
    authors: [],
  });
  assert.ok(page.includes('Mermaidvmd'));
  assert.ok(page.includes('code={"flowchart TD\\n'));
  const source = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.deepEqual((source as any).parseDiagnostics, []);
});
