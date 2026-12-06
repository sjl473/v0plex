import assert from 'node:assert/strict';
import test from 'node:test';
import { parseContentConfig } from '../../vmd_parser/content-config';

const source = `
categories:
  manuals:
    name: "Operations Manual"
    path: "content/manuals"
    articles:
      - path: "getting-started/installation.md"
        tags: ["Getting started", "Installation"]
      - path: "getting-started/overview.md"
        tags: ["Overview"]
  guides:
    name: "User Guides"
    path: "content/guides"
    articles:
      - path: "basics/intro.md"
        tags: ["Guide"]
`;

test('YAML controls category order, article order, path mappings, and per-article tags', () => {
  const config = parseContentConfig(source);
  assert.deepEqual(Object.keys(config.categories), ['manuals', 'guides']);
  assert.equal(config.categories.manuals.name, 'Operations Manual');
  assert.equal(config.categories.manuals.path, 'content/manuals');
  assert.deepEqual(
    config.categories.manuals.articles.map(article => article.path),
    ['getting-started/installation.md', 'getting-started/overview.md']
  );
  assert.deepEqual(config.categories.manuals.articles[0].tags, ['Getting started', 'Installation']);
  assert.deepEqual(config.categories.manuals.articles[1].tags, ['Overview']);
  assert.deepEqual(config.categories.guides.articles[0].tags, ['Guide']);
});

test('YAML config rejects absolute paths and path traversal', () => {
  assert.throws(() => parseContentConfig(source.replace('content/manuals', '/etc/passwd')), /inside the content repository/);
  assert.throws(() => parseContentConfig(source.replace('content/manuals', '../outside')), /inside the content repository/);
});

test('YAML config rejects duplicate article paths and requires tag sequences', () => {
  const duplicated = source.replace('getting-started/overview.md', 'getting-started/installation.md');
  assert.throws(() => parseContentConfig(duplicated), /Duplicate article path/);
  const missingTags = source.replace('tags: ["Guide"]\n', '');
  assert.throws(() => parseContentConfig(missingTags), /tags sequence/);
  const emptyTags = source.replace('tags: ["Guide"]', 'tags: []');
  assert.equal(parseContentConfig(emptyTags).categories.guides.articles[0].tags.length, 0);
});
