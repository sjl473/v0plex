import assert from 'node:assert/strict';
import test from 'node:test';
import type { Root } from 'mdast';
import type { Node } from 'unist';
import { compileWithRemark } from '../../vmd_parser/remark_compiler';
import { normalizeVmdAst } from '../../vmd_parser/vmd_ir';
import { VmdError, VmdErrorCode, type VmdUtil } from '../../vmd_parser/vmd_util';

const util = {
  writeCodeFile() {},
  validateImageExists() {},
  processImageAndGetHash() { return null; }
} as unknown as VmdUtil;

function expectCode(code: VmdErrorCode, source: string): void {
  assert.throws(
    () => compileWithRemark(source, { util }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, code, error.format());
      assert.ok(error.location.line == null || error.location.line > 0);
      return true;
    }
  );
}

function postWithLeft(content: string): string {
  return [
    '::::post',
    ':::left',
    '',
    content,
    '',
    ':::',
    ':::right',
    '',
    '![ok](ok.png)',
    '',
    ':::',
    '::::',
    ''
  ].join('\n');
}

test('E3003 unsafe math is rejected', () => {
  expectCode(VmdErrorCode.MARKDOWN_XSS_DETECTED, '$<script>alert(1)</script>$\n');
});

test('E3001 thumbnail requires src/alt and rejects unknown attributes', () => {
  expectCode(VmdErrorCode.MARKDOWN_SYNTAX_ERROR, ':thumb{src="x.png"}\n');
  expectCode(VmdErrorCode.MARKDOWN_SYNTAX_ERROR, ':thumb{src="x.png" alt="x" width="10"}\n');
});

test('E4000 Post requires exactly Left and Right', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_MISSING_TAGS, ':::post\n\nOnly text.\n\n:::\n');
});

test('E4001 Post Right rejects non-image content and thumbnails', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_INVALID_CONTENT, [
    '::::post',
    ':::left',
    'Left.',
    ':::',
    ':::right',
    'Text is not an image.',
    ':::',
    '::::',
    ''
  ].join('\n'));
  expectCode(VmdErrorCode.EXTENSION_POST_INVALID_CONTENT, [
    '::::post',
    ':::left',
    'Left.',
    ':::',
    ':::right',
    ':thumb{src="thumb.png" alt="thumb"}',
    ':::',
    '::::',
    ''
  ].join('\n'));
});

test('E4002 Post Right requires at least one image', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_MISSING_IMAGE, [
    '::::post',
    ':::left',
    'Left.',
    ':::',
    ':::right',
    ':::',
    '::::',
    ''
  ].join('\n'));
});

test('E4003 Post Right requires image alt text', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_MISSING_ALT, [
    '::::post',
    ':::left',
    'Left.',
    ':::',
    ':::right',
    '![](image.png)',
    ':::',
    '::::',
    ''
  ].join('\n'));
});

test('E4008 Post Left rejects fenced code', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_LFT_CODE_BLOCK, postWithLeft('```ts\nconst x = 1;\n```'));
});

test('E4009 Post Left rejects a nested callout', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_LFT_DISALLOWED_TAG, [
    ':::::post',
    '::::left',
    ':::info',
    'Nested.',
    ':::',
    '::::',
    '::::right',
    '![ok](ok.png)',
    '::::',
    ':::::',
    ''
  ].join('\n'));
});

test('E4009 Post Left rejects thumbnails with the feature-specific error', () => {
  expectCode(
    VmdErrorCode.EXTENSION_POST_LFT_DISALLOWED_TAG,
    postWithLeft(':thumb{src="thumb.png" alt="thumb"}')
  );
});

test('E4010 Post Left rejects block math', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_LFT_BLOCK_MATH, postWithLeft('$$\nx + 1\n$$'));
});

test('E4011 Post Left rejects regular images', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_LFT_IMAGE, postWithLeft('![alt](image.png)'));
});

test('E4012 Post Left rejects blockquotes', () => {
  expectCode(VmdErrorCode.EXTENSION_POST_LFT_BLOCKQUOTE, postWithLeft('> quote'));
});

test('E4014 empty callout is rejected', () => {
  expectCode(VmdErrorCode.EXTENSION_EMPTY_CUSTOM_BLOCK, ':::info\n:::\n');
});

test('E4015 callouts reject tables recursively', () => {
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_TABLE, [
    ':::info',
    '',
    '| Forbidden | Table |',
    '| --- | --- |',
    '| x | y |',
    '',
    ':::',
    ''
  ].join('\n'));
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_TABLE, [
    '::::info',
    ':::warning',
    '',
    '| Nested | Table |',
    '| --- | --- |',
    '| x | y |',
    '',
    ':::',
    '::::',
    ''
  ].join('\n'));
});

test('E4016 callouts reject fenced code but not inline code', () => {
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_CODE_BLOCK, [
    ':::warning',
    'Inline `code` is allowed.',
    '',
    '```ts',
    'const forbidden = true',
    '```',
    ':::',
    ''
  ].join('\n'));
});

test('E4017 callouts reject block math but not inline math', () => {
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_BLOCK_MATH, [
    ':::success',
    'Inline $x^2$ is allowed.',
    '',
    '$$',
    'x + y',
    '$$',
    ':::',
    ''
  ].join('\n'));
});

test('E4018 callouts reject ordinary images and image references recursively', () => {
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_IMAGE, [
    ':::info',
    '- ![Forbidden](image.png)',
    ':::',
    ''
  ].join('\n'));
  expectCode(VmdErrorCode.EXTENSION_CALLOUT_IMAGE, [
    ':::info',
    '![Forbidden reference][logo]',
    ':::',
    '',
    '[logo]: image.png',
    ''
  ].join('\n'));
});

test('E4102 native table and grid reject regular images and thumbnails', () => {
  expectCode(VmdErrorCode.TABLE_DISALLOWED_IMAGE, '| A |\n| --- |\n| ![x](x.png) |\n');
  expectCode(VmdErrorCode.TABLE_DISALLOWED_IMAGE, [
    '| A |',
    '| :-: |',
    '| :thumb{src="x.png" alt="x"} |',
    ''
  ].join('\n'));
});

test('E3001 unknown directives are rejected instead of adding a table wrapper', () => {
  expectCode(VmdErrorCode.MARKDOWN_SYNTAX_ERROR, ':::grid\n\nNot a table.\n\n:::\n');
});

function malformedTable(child: Node): Root {
  return {
    type: 'root',
    children: [{
      type: 'table',
      align: [],
      children: [{
        type: 'tableRow',
        children: [{ type: 'tableCell', children: [child] }]
      }]
    } as any]
  };
}

test('E4100 malformed table structure is rejected during normalization', () => {
  assert.throws(
    () => normalizeVmdAst({ type: 'root', children: [{ type: 'table', align: [], children: [] }] }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, VmdErrorCode.TABLE_INVALID_CONTENT);
      return true;
    }
  );
});

test('E4101/E4103/E4104/E4105/E4106 table validators cover synthetic invalid ASTs', () => {
  const cases: Array<[VmdErrorCode, Node]> = [
    [VmdErrorCode.TABLE_DISALLOWED_BLOCK_ELEMENT, { type: 'html', value: '<div>' } as any],
    [VmdErrorCode.TABLE_DISALLOWED_LIST, { type: 'list', ordered: false, children: [] } as any],
    [VmdErrorCode.TABLE_DISALLOWED_BLOCKQUOTE, { type: 'blockquote', children: [] } as any],
    [VmdErrorCode.TABLE_DISALLOWED_CODE_BLOCK, { type: 'code', value: 'x' } as any],
    [VmdErrorCode.TABLE_DISALLOWED_BLOCK_MATH, { type: 'math', value: 'x' } as any]
  ];

  for (const [code, child] of cases) {
    assert.throws(
      () => normalizeVmdAst(malformedTable(child)),
      (error: unknown) => {
        assert.ok(error instanceof VmdError);
        assert.equal(error.code, code);
        return true;
      }
    );
  }
});
