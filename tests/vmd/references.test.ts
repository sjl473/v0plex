import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePage } from '../../gen_web_util/page_generator';
import { compileWithRemark } from '../../vmd_parser/remark_compiler';
import type { VmdCompilerHost } from '../../vmd_parser/types';

const host: VmdCompilerHost = {
  writeCodeFile: () => undefined,
  resolveArticleLink: href => href,
  validateImageExists: () => undefined,
  processImageAndGetHash: () => null,
  getImageWebPath: hashName => `/images/${hashName}`
};

function compile(markdown: string): string {
  return compileWithRemark(markdown, { util: host }).html;
}

test('GFM full, collapsed, and shortcut reference links share definitions', () => {
  const html = compile([
    '[Full text][Project] [Project][] [project] [missing]',
    '',
    '[PROJECT]: https://example.com "Project title"',
    '[project]: https://duplicate.example'
  ].join('\n'));

  assert.match(html, /<Avmd href="https:\/\/example\.com" title="Project title">Full text<\/Avmd>/);
  assert.match(html, /<Avmd href="https:\/\/example\.com" title="Project title">Project<\/Avmd>/);
  assert.match(html, /<Avmd href="https:\/\/example\.com" title="Project title">project<\/Avmd>/);
  assert.doesNotMatch(html, /duplicate\.example/);
  assert.match(html, /\[missing\]/);
  assert.equal((html.match(/<Avmd href="https:\/\/example\.com"/g) || []).length, 3);
});

test('reference links preserve same-page fragment targets', () => {
  const html = compile('[Jump to the note][note]\n\n[note]: #user-content-fn-1');
  assert.equal(
    html,
    '<Pvmd><Avmd href="#user-content-fn-1">Jump to the note</Avmd></Pvmd>\n'
  );
});

test('GFM footnotes jump to endnotes and repeated references have backlinks', () => {
  const html = compile([
    'First[^beta], second[^alpha], and first again[^BETA].',
    '',
    '[^alpha]: Alpha with [a site].',
    '[^beta]: Beta **note**.',
    '',
    '[a site]: https://example.com'
  ].join('\n'));

  assert.match(html, /First<FootnoteRefvmd id="user-content-fnref-1" href="#user-content-fn-1">1<\/FootnoteRefvmd>/);
  assert.match(html, /second<FootnoteRefvmd id="user-content-fnref-2" href="#user-content-fn-2">2<\/FootnoteRefvmd>/);
  assert.match(html, /again<FootnoteRefvmd id="user-content-fnref-1-2" href="#user-content-fn-1">1<\/FootnoteRefvmd>/);
  assert.match(html, /<Footnotevmd id="user-content-fn-1"><Pvmd>Beta <Boldvmd>note<\/Boldvmd>\./);
  assert.match(html, /href="#user-content-fnref-1" label="Back to reference 1-1"/);
  assert.match(html, /href="#user-content-fnref-1-2" label="Back to reference 1-2"/);
  assert.match(html, /<Footnotevmd id="user-content-fn-2"><Pvmd>Alpha with <Avmd href="https:\/\/example\.com">a site<\/Avmd>\./);
  assert.match(html, /href="#user-content-fnref-2" label="Back to reference 2"/);
  assert.ok(html.indexOf('id="user-content-fn-1"') < html.indexOf('id="user-content-fn-2"'));
});

test('references inside footnotes are numbered and included in backlinks', () => {
  const html = compile([
    'A[^a], B[^b].',
    '',
    '[^a]: A uses C[^c].',
    '[^b]: B references A again[^a].',
    '[^c]: C.'
  ].join('\n'));

  assert.match(html, /C<FootnoteRefvmd id="user-content-fnref-3" href="#user-content-fn-3">3<\/FootnoteRefvmd>/);
  assert.match(html, /again<FootnoteRefvmd id="user-content-fnref-1-2" href="#user-content-fn-1">1<\/FootnoteRefvmd>/);
  assert.match(html, /href="#user-content-fnref-1" label="Back to reference 1-1"/);
  assert.match(html, /href="#user-content-fnref-1-2" label="Back to reference 1-2"/);
  assert.match(html, /<Footnotevmd id="user-content-fn-3"><Pvmd>C\./);
});

test('unreferenced footnote definitions do not create an empty footnote section', () => {
  const html = compile('Plain text.\n\n[^unused]: Not shown.');
  assert.equal(html, '<Pvmd>Plain text.</Pvmd>\n');
  assert.doesNotMatch(html, /Footnotesvmd|Not shown/);
});

test('generated pages import all footnote components used by the compiler', () => {
  const page = generatePage({
    content: compile('A note[^1].\n\n[^1]: Note text.'),
    title: 'Footnotes',
    createdAt: '2026-01-01',
    lastUpdatedAt: '2026-01-01',
    authors: []
  });

  for (const component of [
    'FootnoteRefvmd',
    'Footnotesvmd',
    'Footnotevmd',
    'FootnoteBacklinkvmd'
  ]) {
    assert.match(page, new RegExp(component));
  }
  assert.match(page, /import \{[^}]*FootnoteRefvmd[^}]*\} from "@\/components\/vmd\/vmdimporter"/);
});
