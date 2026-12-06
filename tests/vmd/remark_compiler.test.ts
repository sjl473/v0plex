import assert from 'node:assert/strict';
import test from 'node:test';
import { compileWithRemark, parseVmd } from '../../vmd_parser/remark_compiler';
import { VmdError, VmdErrorCode, type VmdUtil } from '../../vmd_parser/vmd_util';

function createAssetDouble() {
  const code = new Map<string, string>();
  const images: string[] = [];
  const util = {
    writeCodeFile(text: string, hash: string) {
      code.set(hash, text);
    },
    validateImageExists(src: string) {
      images.push(src);
    },
    processImageAndGetHash(src: string) {
      return `hashed-${src.split('.')[0]}`;
    }
  } as unknown as VmdUtil;
  return { util, code, images };
}

test('callout normalizes to positioned canonical IR with one label-based title', () => {
  const ast = parseVmd(':::info[Title]\nSome **bold**.\n:::\n');
  const info = ast.children[0] as any;
  assert.equal(info.type, 'vmdCallout');
  assert.equal(info.kind, 'info');
  assert.equal(info.flow, true);
  assert.deepEqual(info.attributes, [{ name: 'title', value: 'Title' }]);
  assert.equal(info.children[0].children[1].type, 'strong');
  assert.equal(info.position.start.line, 1);
  assert.equal(info.position.end.line, 3);
});

test('callouts allow inline code, inline math, and small thumbnails', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark([
    ':::info[Inline only]',
    'Text with `inlineCode()`, $x^2$, and :thumb{src="small.png" alt="Small"}.',
    ':::',
    ''
  ].join('\n'), { util });
  assert.match(result.html, /<Infovmd title="Inline only">/);
  assert.match(result.html, /<Inlinecodevmd/);
  assert.match(result.html, /<Inlinemathvmd/);
  assert.match(result.html, /<Smallimgvmd/);
  assert.doesNotMatch(result.html, /<Blockcodevmd|<Blockmathvmd|<Imgvmd|<Tablevmd|<Tablegridvmd|<Postvmd/);
});

test('standard Markdown renders without treating braces as expressions', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark(
    '# Title\n\nText with { braces }, **bold**, and a hard break:  \nnext line.\n',
    { util }
  );
  assert.match(result.html, /<H1vmd>Title<\/H1vmd>/);
  assert.match(result.html, /&#123; braces &#125;/);
  assert.match(result.html, /<Boldvmd>bold<\/Boldvmd>/);
  assert.match(result.html, /<Brvmd><\/Brvmd>/);
});

test('grid cells share the standard inline code and math renderers', () => {
  const { util, code } = createAssetDouble();
  const result = compileWithRemark([
    '| A | B |',
    '| :--- | ---: |',
    '| `a\\|b` | $x^2$ |',
    ''
  ].join('\n'), { util });

  assert.match(result.html, /<Tablegridvmd>/);
  assert.match(result.html, /<Inlinecodevmd filePath="[a-f0-9]{64}"><\/Inlinecodevmd>/);
  assert.match(result.html, /<Inlinemathvmd formula="x\^2"><\/Inlinemathvmd>/);
  assert.doesNotMatch(result.html, /&lt;Inlinecodevmd|&lt;Inlinemathvmd/);
  assert.equal([...code.values()][0], 'a|b');
});

test('native GFM table needs no wrapper', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark('| A |\n| --- |\n| **x** |\n', { util });
  assert.match(result.html, /<Tablevmd>/);
  assert.match(result.html, /<Boldvmd>x<\/Boldvmd>/);
});

test('table variant follows separator alignment, not row count or directives', () => {
  const { util } = createAssetDouble();
  const plain = compileWithRemark('| A |\n| --- |\n| x |\n| y |\n', { util });
  const aligned = compileWithRemark('| A |\n| :-: |\n| x |\n', { util });
  assert.match(plain.html, /<Tablevmd>/);
  assert.doesNotMatch(plain.html, /<Tablegridvmd>/);
  assert.match(aligned.html, /<Tablegridvmd>/);
  assert.match(aligned.html, /align="center"/);
});

test('post has explicit left/right sections and ordered images', () => {
  const { util, images, code } = createAssetDouble();
  const result = compileWithRemark([
    ':::::post',
    '::::left',
    '',
    'Left **bold**.',
    '',
    '::::',
    '::::right',
    '',
    '![a](a.png)',
    '',
    '![b](b.png)',
    '',
    '::::',
    ':::::',
    ''
  ].join('\n'), { util, currentFile: 'dev/page.md' });

  assert.match(result.html, /<Postvmd>/);
  assert.match(result.html, /<Boldvmd>bold<\/Boldvmd>/);
  assert.equal((result.html.match(/<Imgvmd/g) || []).length, 2);
  assert.deepEqual(images, ['a.png', 'b.png']);
  assert.equal(code.size, 0);
});

test('thumb processes src and alt through the normal image pipeline', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark(
    'Before :thumb{src="thumb.png" alt="description" title="Title"} after\n',
    { util }
  );
  assert.match(result.html, /<Smallimgvmd src="[^"]*hashed-thumb\.png" alt="description" title="Title"><\/Smallimgvmd>/);
});

test('code and emphasis-like text are opaque leaves', () => {
  const { util, code } = createAssetDouble();
  const result = compileWithRemark([
    'Inline `**x **` stays unchanged.',
    '',
    '```md',
    ':::info',
    '**y **',
    ':::',
    '<info>',
    '```',
    ''
  ].join('\n'), { util });

  assert.ok([...code.values()].includes('**x **'));
  assert.ok([...code.values()].includes(':::info\n**y **\n:::\n<info>'));
  assert.doesNotMatch(result.html, /<Infovmd>/);
});

test('mermaid fences select the interactive backend and preserve source code', () => {
  const { util, code } = createAssetDouble();
  const result = compileWithRemark([
    '```mermaid',
    'graph TD',
    '  A[Start] --> B[Offline]',
    '```',
    ''
  ].join('\n'), { util });
  assert.match(result.html, /<Mermaidvmd code=\{"graph TD\\n  A\[Start\] --> B\[Offline\]"\}><\/Mermaidvmd>/);
  assert.doesNotMatch(result.html, /<Blockcodevmd/);
  assert.ok([...code.values()].includes('graph TD\n  A[Start] --> B[Offline]'));
  assert.equal(result.generatedFiles.length, 1);
});

test('escaped backticks, valid code spans, and closed tilde fences are accepted', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark([
    'Escaped \\`literal\\` and `validCode()` are accepted.',
    '',
    '~~~~text',
    '```',
    '~~~~',
    ''
  ].join('\n'), { util });
  assert.match(result.html, /`literal`/);
  assert.equal(result.generatedFiles.length, 2);
});

test('standard Markdown nodes and references use one recursive backend', () => {
  const { util } = createAssetDouble();
  const result = compileWithRemark([
    '> Quote with ***both***.',
    '',
    '- [link](https://example.com)',
    '- ![reference][logo]',
    '',
    '[logo]: logo.png "Logo"',
    ''
  ].join('\n'), { util });

  assert.match(result.html, /<Bolditvmd>both<\/Bolditvmd>/);
  assert.match(result.html, /<Avmd href="https:\/\/example\.com">link<\/Avmd>/);
  assert.match(result.html, /<Imgvmd src="[^"]*hashed-logo\.png" alt="reference" title="Logo"><\/Imgvmd>/);
});

test('callout validation rejects a nested post before rendering', () => {
  const { util } = createAssetDouble();
  assert.throws(
    () => compileWithRemark(':::info\n::::post\n::::\n:::\n', { util }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING);
      return true;
    }
  );
});

test('HTML syntax is rejected rather than treated as a second grammar', () => {
  const { util } = createAssetDouble();
  assert.throws(
    () => compileWithRemark('<info>Text</info>\n', { util }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, VmdErrorCode.MARKDOWN_SYNTAX_ERROR);
      return true;
    }
  );
});

test('unknown directives are rejected by the closed grammar', () => {
  const { util } = createAssetDouble();
  assert.throws(
    () => compileWithRemark(':::unknown\nText\n:::\n', { util }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, VmdErrorCode.MARKDOWN_SYNTAX_ERROR);
      return true;
    }
  );
});

test('post diagnostics use IR positions plus the frontmatter offset', () => {
  const { util } = createAssetDouble();
  assert.throws(
    () => compileWithRemark(':::post\n\nText\n\n:::\n', {
      util,
      currentFile: 'dev/page.md',
      frontmatterLineOffset: 7
    }),
    (error: unknown) => {
      assert.ok(error instanceof VmdError);
      assert.equal(error.code, VmdErrorCode.EXTENSION_POST_MISSING_TAGS);
      assert.equal(error.location.line, 8);
      return true;
    }
  );
});
