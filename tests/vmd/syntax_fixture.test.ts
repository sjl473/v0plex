import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseFrontmatterDocument } from '../../vmd_parser/frontmatter';
import { compileWithRemark, parseVmd, parseVmdSyntax } from '../../vmd_parser/remark_compiler';
import { extractSearchText, stripVmdCustomTags } from '../../vmd_parser/remark_document';
import type { VmdUtil } from '../../vmd_parser/vmd_util';

const fixturePath = path.resolve(__dirname, 'fixtures/all-syntax.md');
const source = fs.readFileSync(fixturePath, 'utf8');
const { body, attributes, frontmatterLineCount } = parseFrontmatterDocument(source);

function createAssets() {
  const code: string[] = [];
  const images: string[] = [];
  const util = {
    writeCodeFile(text: string) {
      code.push(text);
    },
    validateImageExists(src: string) {
      images.push(src);
    },
    processImageAndGetHash() {
      return 'fixture-hash';
    }
  } as unknown as VmdUtil;
  return { util, code, images };
}

test('all-syntax fixture has complete valid frontmatter', () => {
  assert.equal(attributes.title, 'VMD complete syntax example');
  assert.equal(attributes.created_at, '2026-01-01');
  assert.equal(attributes.last_updated_at, '2026-01-01');
  assert.equal(attributes.authors, undefined);
  assert.equal(frontmatterLineCount, 5);
});

test('all-syntax fixture uses only Markdown and directives, never HTML nodes', () => {
  const syntax = parseVmdSyntax(body);
  const visit = (node: any): void => {
    assert.notEqual(node.type, 'html');
    if (node.children) for (const child of node.children) visit(child);
  };
  visit(syntax);
});

test('all-syntax fixture compiles every supported output component', () => {
  const { util, code, images } = createAssets();
  const result = compileWithRemark(body, {
    util,
    currentFile: fixturePath,
    frontmatterLineOffset: frontmatterLineCount
  });

  const components = [
    'H1vmd', 'H3vmd', 'H6vmd', 'Pvmd', 'Boldvmd', 'Italicvmd',
    'Bolditvmd', 'Strikevmd', 'Inlinecodevmd', 'Blockcodevmd',
    'Inlinemathvmd', 'Blockmathvmd', 'Avmd', 'Imgvmd', 'Smallimgvmd',
    'Ulvmd', 'Olvmd', 'Livmd', 'Blockquotevmd', 'Brvmd',
    'Tablevmd', 'Tablegridvmd', 'Infovmd', 'Warningvmd', 'Successvmd',
    'Postvmd', 'Lftvmd', 'Rtvmd'
  ];
  for (const component of components) {
    assert.ok(result.html.includes(`<${component}`), `missing <${component}>`);
  }

  assert.equal(images.length, 9);
  assert.match(result.html, /<Avmd href="https:\/\/example\.com">A linked thumbnail <Smallimgvmd/);
  assert.match(result.html, /<Infovmd title="Callout with grid and thumbnail">[\s\S]*<Tablegridvmd>/);
  assert.ok(!images.includes('not-an-image.png'));
  assert.ok(code.some(text => text.includes('<info>This is code, not a callout.</info>')));
  assert.ok(code.some(text => text.includes('![not an image](not-an-image.png)')));
});

test('all-syntax fixture supports search and download backends', () => {
  const search = extractSearchText(parseVmd(body));
  assert.match(search, /VMD complete syntax example/);
  assert.match(search, /Plain text with Unicode: 中文、日本語、한국어、emoji 🚀\./);
  assert.match(search, /export const example: Example = \{ answer: 42 \}/);

  const download = stripVmdCustomTags(body);
  assert.match(download, /An information callout with \*\*bold\*\*/);
  assert.match(download, /!\[Standard image]\(\.\/assets\/example\.svg "Standard image title"\)/);
  assert.match(download, /<info>This is code, not a callout\.<\/info>/);
});
