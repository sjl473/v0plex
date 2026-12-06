import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseFrontmatterDocument } from '../../vmd_parser/frontmatter';
import { compileWithRemark, parseVmd, parseVmdSyntax } from '../../vmd_parser/remark_compiler';
import { extractSearchText } from '../../vmd_parser/remark_document';
import { vmdChildren } from '../../vmd_parser/vmd_ir';
import { VmdError, VmdErrorCode, type VmdUtil } from '../../vmd_parser/vmd_util';

const validDir = path.resolve(__dirname, 'fixtures/valid');
const invalidDir = path.resolve(__dirname, 'fixtures/invalid');

function readFixture(directory: string, file: string) {
  const filePath = path.join(directory, file);
  const source = fs.readFileSync(filePath, 'utf8');
  const parsed = parseFrontmatterDocument(source);
  return { filePath, source, ...parsed };
}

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
    processImageAndGetHash(src: string) {
      return `hash-${path.basename(src).replace(/[^a-zA-Z0-9]/g, '-')}`;
    }
  } as unknown as VmdUtil;
  return { util, code, images };
}

const validCases = [
  {
    file: 'technical-guide.md',
    title: 'VMD technical guide fixture',
    visible: 'The rendering pipeline parses',
    imageCount: 6
  },
  {
    file: 'research-report.md',
    title: 'VMD research report fixture',
    visible: 'This report provides a second long valid input',
    imageCount: 5
  },
  {
    file: 'nested-handbook.md',
    title: 'VMD nested handbook fixture',
    visible: 'This document concentrates on nested directives',
    imageCount: 5
  },
  {
    file: 'blockquotes-and-references.md',
    title: 'Blockquotes and reference links fixture',
    visible: 'Reference forms',
    imageCount: 2,
    components: ['Blockquotevmd', 'Avmd', 'Imgvmd']
  }
];

for (const fixture of validCases) {
  test(`complex valid fixture: ${fixture.file}`, () => {
    const { filePath, body, frontmatterLineCount } = readFixture(validDir, fixture.file);
    const { util, code, images } = createAssets();
    const result = compileWithRemark(body, {
      util,
      currentFile: filePath,
      frontmatterLineOffset: frontmatterLineCount
    });

    const requiredComponents = ('components' in fixture ? fixture.components : undefined) ||
      ['Postvmd', 'Tablegridvmd', 'Smallimgvmd', 'Infovmd', 'Warningvmd', 'Successvmd'];
    for (const component of requiredComponents) {
      assert.ok(result.html.includes(`<${component}`), `${fixture.file}: missing ${component}`);
    }
    assert.equal(images.length, fixture.imageCount, `${fixture.file}: unexpected image workload`);
    assert.ok(code.length >= 1);

    const search = extractSearchText(parseVmd(body));
    assert.ok(search.includes(fixture.title));
    assert.ok(search.includes(fixture.visible));

    const syntax = parseVmdSyntax(body);
    const ir = parseVmd(body);
    const assertTree = (node: any, normalized: boolean): void => {
      assert.notEqual(node.type, 'html');
      if (normalized) assert.ok(!node.type.endsWith('Directive'));
      const children = normalized ? vmdChildren(node) : node.children || [];
      for (const child of children) assertTree(child, normalized);
    };
    assertTree(syntax, false);
    assertTree(ir, true);
  });
}

const invalidCases: Array<{
  file: string;
  code: VmdErrorCode;
  marker: string;
}> = [
  {
    file: 'post-left-code.md',
    code: VmdErrorCode.EXTENSION_POST_LFT_CODE_BLOCK,
    marker: '```ts'
  },
  {
    file: 'post-right-text.md',
    code: VmdErrorCode.EXTENSION_POST_INVALID_CONTENT,
    marker: 'Right-side plain text must fail.'
  },
  {
    file: 'post-missing-alt.md',
    code: VmdErrorCode.EXTENSION_POST_MISSING_ALT,
    marker: '![](../assets/example.svg)'
  },
  {
    file: 'table-image.md',
    code: VmdErrorCode.TABLE_DISALLOWED_IMAGE,
    marker: '![Table image]'
  },
  {
    file: 'nested-post.md',
    code: VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING,
    marker: '::::post'
  },
  {
    file: 'unknown-directive.md',
    code: VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
    marker: ':::grid'
  },
  {
    file: 'thumb-missing-alt.md',
    code: VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
    marker: ':thumb{src="../assets/example.svg"}'
  },
  {
    file: 'table-missing-leading-blank.md',
    code: VmdErrorCode.TABLE_SPACING_REQUIRED,
    marker: '| A | B |'
  },
  {
    file: 'table-missing-trailing-blank.md',
    code: VmdErrorCode.TABLE_SPACING_REQUIRED,
    marker: '| A | B |'
  },
  {
    file: 'post-missing-right.md',
    code: VmdErrorCode.EXTENSION_POST_MISSING_TAGS,
    marker: '::::post'
  },
  {
    file: 'callout-table.md',
    code: VmdErrorCode.EXTENSION_CALLOUT_TABLE,
    marker: '| Illegal | Table |'
  },
  {
    file: 'callout-code-block.md',
    code: VmdErrorCode.EXTENSION_CALLOUT_CODE_BLOCK,
    marker: '```ts\nconst illegalInsideCallout'
  },
  {
    file: 'callout-block-math.md',
    code: VmdErrorCode.EXTENSION_CALLOUT_BLOCK_MATH,
    marker: '$$\n\\int_0^1'
  },
  {
    file: 'callout-image.md',
    code: VmdErrorCode.EXTENSION_CALLOUT_IMAGE,
    marker: '![Illegal callout image]'
  },
  {
    file: 'unclosed-inline-code.md',
    code: VmdErrorCode.MARKDOWN_UNCLOSED_CODE_SPAN,
    marker: '`normalizeVmdAst()'
  },
  {
    file: 'unclosed-code-fence.md',
    code: VmdErrorCode.MARKDOWN_UNCLOSED_CODE_FENCE,
    marker: '```ts'
  }
];

for (const fixture of invalidCases) {
  test(`complex invalid fixture: ${fixture.file} → ${fixture.code}`, () => {
    const { filePath, body, frontmatterLineCount } = readFixture(invalidDir, fixture.file);
    const markerOffset = body.indexOf(fixture.marker);
    assert.ok(markerOffset >= 0, `${fixture.file}: marker not found`);
    const bodyLine = body.slice(0, markerOffset).split('\n').length;
    const expectedLine = bodyLine + frontmatterLineCount;

    assert.throws(
      () => compileWithRemark(body, {
        util: createAssets().util,
        currentFile: filePath,
        frontmatterLineOffset: frontmatterLineCount
      }),
      (error: unknown) => {
        assert.ok(error instanceof VmdError);
        assert.equal(error.code, fixture.code, error.format());
        assert.equal(error.location.file, filePath);
        assert.equal(error.location.line, expectedLine);
        assert.ok(error.location.column && error.location.column > 0);
        return true;
      }
    );
  });
}
