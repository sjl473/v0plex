import assert from 'node:assert/strict';
import test from 'node:test';
import { parseVmd } from '../../vmd_parser/remark_compiler';
import {
  extractSearchText,
  rewriteImageUrlsInPlace,
  serializeVmdMarkdown,
  stripVmdCustomTags,
  stripVmdWrappersInPlace
} from '../../vmd_parser/remark_document';

test('download serializer removes VMD wrappers but preserves Markdown children', () => {
  const output = stripVmdCustomTags([
    ':::info[Title]',
    'Some **bold** text and $x^2$ math.',
    ':::',
    '',
    '::::post',
    ':::left',
    'Left `code`.',
    ':::',
    ':::right',
    '![alt](img.png)',
    ':::',
    '::::',
    ''
  ].join('\n'));

  assert.match(output, /Some \*\*bold\*\* text and \$x\^2\$ math\./);
  assert.match(output, /Left `code`\./);
  assert.match(output, /!\[alt]\(img\.png\)/);
  assert.doesNotMatch(output, /:::|Title/);
});

test('image rewriting touches real image nodes but never code', () => {
  const ast = parseVmd([
    '![real](local.png)',
    '',
    'Inline `![fake](inline.png)` stays.',
    '',
    '```md',
    '![fake](block.png)',
    '```',
    ''
  ].join('\n'));

  rewriteImageUrlsInPlace(ast, src => `images/staged-${src}`);
  const output = serializeVmdMarkdown(ast);

  assert.match(output, /!\[real]\(images\/staged-local\.png\)/);
  assert.match(output, /`!\[fake]\(inline\.png\)`/);
  assert.match(output, /!\[fake]\(block\.png\)/);
  assert.doesNotMatch(output, /staged-inline|staged-block/);
});

test('thumbnail URLs are rewritten through the same image visitor', () => {
  const ast = parseVmd(':thumb{src="thumb.png" alt="thumb"}\n');
  rewriteImageUrlsInPlace(ast, src => `images/${src}`);
  const output = serializeVmdMarkdown(stripVmdWrappersInPlace(ast));
  assert.match(output, /!\[thumb]\(images\/thumb\.png\)/);
});

test('search extraction emits text per block without markup', () => {
  const ast = parseVmd([
    '# Hello **world**',
    '',
    ':::info[Title]',
    'Callout with `code` and $x^2$.',
    ':::',
    '',
    '```ts',
    'const answer = 42;',
    '```',
    ''
  ].join('\n'));
  const output = extractSearchText(ast);

  assert.equal(output, [
    'Hello world',
    'Title',
    'Callout with code and x^2.',
    'const answer = 42;'
  ].join('\n'));
  assert.doesNotMatch(output, /\*\*|:::|```/);
});

test('grid table survives wrapper removal and Markdown serialization', () => {
  const ast = stripVmdWrappersInPlace(parseVmd([
    '| A | B |',
    '| :--- | ---: |',
    '| `x` | $y$ |',
    ''
  ].join('\n')));
  const output = serializeVmdMarkdown(ast);

  assert.match(output, /\| A\s+\|\s+B\s+\|/);
  assert.match(output, /`x`/);
  assert.match(output, /\$y\$/);
  assert.doesNotMatch(output, /:::|grid/);
});
