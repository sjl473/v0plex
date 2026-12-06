import assert from 'node:assert/strict';
import test from 'node:test';
import { parseVmd } from '../../vmd_parser/remark_compiler';
import { extractSearchText } from '../../vmd_parser/remark_document';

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
