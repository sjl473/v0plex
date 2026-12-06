import assert from 'node:assert/strict';
import test from 'node:test';
import { parseFrontmatterDocument } from '../../vmd_parser/frontmatter';

test('frontmatter parses optional structured authors and dates', () => {
  const result = parseFrontmatterDocument([
    '---',
    'title: "A: B"',
    'created_at: 2026-01-02',
    'authors:',
    '  - name: "Alice"',
    '    email: "alice@example.com"',
    '    github: "https://github.com/alice"',
    '---',
    '',
    '# Body',
    ''
  ].join('\n'));

  assert.equal(result.attributes.title, 'A: B');
  assert.equal(result.attributes.created_at, '2026-01-02');
  assert.deepEqual(result.attributes.authors, [{
    name: 'Alice',
    email: 'alice@example.com',
    github: 'https://github.com/alice'
  }]);
  assert.equal(result.frontmatterLineCount, 8);
  assert.match(result.body, /# Body/);
});

test('empty frontmatter is also optional', () => {
  const result = parseFrontmatterDocument('---\n---\n# Body\n');
  assert.deepEqual(result.attributes, {});
  assert.equal(result.frontmatterLineCount, 2);
  assert.equal(result.body, '# Body\n');
});

test('documents without frontmatter remain byte-for-byte unchanged', () => {
  const source = '# Body\n\nNo metadata.\n';
  assert.deepEqual(parseFrontmatterDocument(source), {
    attributes: {},
    body: source,
    frontmatterLineCount: 0
  });
});
