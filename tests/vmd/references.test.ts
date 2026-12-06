import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseFrontmatterDocument } from '../../vmd_parser/frontmatter';
import { compileWithRemark } from '../../vmd_parser/remark_compiler';
import { VmdUtil } from '../../vmd_parser/vmd_util';

const util = {
  writeCodeFile() {},
  validateImageExists() {},
  processImageAndGetHash() { return 'reference-hash'; }
} as unknown as VmdUtil;

test('blockquotes support simple, lazy, nested, list, code, math, and thumbnail content', () => {
  const file = path.resolve(__dirname, 'fixtures/valid/blockquotes-and-references.md');
  const { body } = parseFrontmatterDocument(fs.readFileSync(file, 'utf8'));
  const result = compileWithRemark(body, { util });

  assert.match(result.html, /<Blockquotevmd><Pvmd>fffff<\/Pvmd>/);
  assert.match(result.html, /and this lazy continuation line is still part of the quoted paragraph/);
  assert.ok((result.html.match(/<Blockquotevmd>/g) || []).length >= 5);
  assert.match(result.html, /<Ulvmd>[\s\S]*First item with/);
  assert.match(result.html, /<Blockcodevmd/);
  assert.match(result.html, /Quoted thumbnail/);
});

test('reference links resolve full, collapsed, shortcut, case-insensitive, forward, and container definitions', () => {
  const file = path.resolve(__dirname, 'fixtures/valid/blockquotes-and-references.md');
  const { body } = parseFrontmatterDocument(fs.readFileSync(file, 'utf8'));
  const result = compileWithRemark(body, { util });

  for (const href of [
    'https://example.com/docs',
    'https://example.com/collapsed',
    'https://example.com/shortcut',
    'https://example.com/later',
    'https://example.com/container'
  ]) {
    assert.ok(result.html.includes(`href="${href}"`), `missing ${href}`);
  }
  assert.ok(result.html.includes('href="https://example.com/first"'));
  assert.ok(!result.html.includes('href="https://example.com/second"'));
});

test('undefined references remain plain text following CommonMark', () => {
  const result = compileWithRemark('[missing] and [also][missing]\n', { util });
  assert.match(result.html, /\[missing\] and \[also\]\[missing\]/);
  assert.doesNotMatch(result.html, /<Avmd/);
});

test('relative article links resolve through the YAML source-to-route map', () => {
  const linkUtil = new VmdUtil('/project');
  const currentFile = '/project/dev/content/manuals/getting-started/overview.md';
  const target = '/project/dev/content/manuals/getting-started/installation.md';
  (linkUtil as any).articleLinks.set(target, '/page/installation-hash');
  const result = compileWithRemark('[Installation](./installation.md#step-1)\n', {
    util: linkUtil,
    currentFile
  });
  assert.match(result.html, /<Avmd href="\/page\/installation-hash#step-1">Installation<\/Avmd>/);
});

test('reference images render as blocks with their resolved URL, alt, and title', () => {
  const file = path.resolve(__dirname, 'fixtures/valid/blockquotes-and-references.md');
  const { body } = parseFrontmatterDocument(fs.readFileSync(file, 'utf8'));
  const result = compileWithRemark(body, { util });

  assert.match(result.html, /\n<Imgvmd src="[^"]*reference-hash\.svg" alt="Reference image" title="Reference logo"><\/Imgvmd>\n/);
  assert.doesNotMatch(result.html, /<Pvmd><Imgvmd[^>]*alt="Reference image"/);
});
