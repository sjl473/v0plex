import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('parser modules never import the web generator', () => {
  const parserDir = path.resolve('vmd_parser');
  const sourceFiles = fs.readdirSync(parserDir)
    .filter(file => file.endsWith('.ts'));

  assert.ok(sourceFiles.length > 0);
  for (const file of sourceFiles) {
    const source = fs.readFileSync(path.join(parserDir, file), 'utf8');
    assert.doesNotMatch(source, /gen_web_util/, `${file} must stay independent of web generation`);
  }
});

test('configuration stays separate from build and generation code', () => {
  const configDir = path.resolve('config');
  const sourceFiles = fs.readdirSync(configDir)
    .filter(file => file.endsWith('.ts'))
    .sort();

  assert.deepEqual(sourceFiles, ['min-site.config.ts', 'site.config.ts', 'translations.ts']);
  for (const file of sourceFiles) {
    const source = fs.readFileSync(path.join(configDir, file), 'utf8');
    assert.doesNotMatch(source, /gen_web_util/, `${file} must not depend on web generation`);
  }
});

test('web generation owns the CLI and Next.js page generator', () => {
  assert.ok(fs.existsSync(path.resolve('gen_web_util/main.ts')));
  assert.ok(fs.existsSync(path.resolve('gen_web_util/page_generator.ts')));
  assert.ok(!fs.existsSync(path.resolve('vmd_parser/main.ts')));
  assert.ok(!fs.existsSync(path.resolve('vmd_parser/page_generator.ts')));
});
