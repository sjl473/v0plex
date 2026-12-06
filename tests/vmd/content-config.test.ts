import assert from 'node:assert/strict';
import test from 'node:test';
import { parseContentConfig } from '../../vmd_parser/content-config';

const source = `
categories:
  manuals:
    name: "操作手册 中文"
    path: "content/manuals"
    articles:
      - path: "getting-started/installation.md"
        tags: ["入门", "安装"]
      - path: "getting-started/overview.md"
        tags: ["概览"]
  guides:
    name: "使用指南"
    path: "content/guides"
    articles:
      - path: "basics/intro.md"
        tags: ["指南"]
`;

test('YAML controls category order, article order, path mappings, and per-article tags', () => {
  const config = parseContentConfig(source);
  assert.deepEqual(Object.keys(config.categories), ['manuals', 'guides']);
  assert.equal(config.categories.manuals.name, '操作手册 中文');
  assert.equal(config.categories.manuals.path, 'content/manuals');
  assert.deepEqual(
    config.categories.manuals.articles.map(article => article.path),
    ['getting-started/installation.md', 'getting-started/overview.md']
  );
  assert.deepEqual(config.categories.manuals.articles[0].tags, ['入门', '安装']);
  assert.deepEqual(config.categories.manuals.articles[1].tags, ['概览']);
  assert.deepEqual(config.categories.guides.articles[0].tags, ['指南']);
});

test('YAML config rejects absolute paths and path traversal', () => {
  assert.throws(() => parseContentConfig(source.replace('content/manuals', '/etc/passwd')), /inside the content repository/);
  assert.throws(() => parseContentConfig(source.replace('content/manuals', '../outside')), /inside the content repository/);
});

test('YAML config rejects duplicate article paths and requires tag sequences', () => {
  const duplicated = source.replace('getting-started/overview.md', 'getting-started/installation.md');
  assert.throws(() => parseContentConfig(duplicated), /Duplicate article path/);
  const missingTags = source.replace('tags: ["指南"]\n', '');
  assert.throws(() => parseContentConfig(missingTags), /tags sequence/);
  const emptyTags = source.replace('tags: ["指南"]', 'tags: []');
  assert.equal(parseContentConfig(emptyTags).categories.guides.articles[0].tags.length, 0);
});
