import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getStrings,
  getTranslationCatalog,
} from '../../config/site.config';
import { SITE_LANGUAGE, SITE_TITLE_BASE } from '../../config/min-site.config';
import {
  interpolateString,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
} from '../../config/translations';
import { generatePage } from '../../gen_web_util/page_generator';

function assertSameShape(reference: unknown, translated: unknown, path = ''): void {
  if (typeof reference === 'string') {
    assert.equal(typeof translated, 'string', `${path} must be a string`);
    if (typeof translated !== 'string') return;
    assert.ok(translated.length > 0, `${path} must not be empty`);
    return;
  }

  assert.ok(reference && typeof reference === 'object');
  assert.ok(translated && typeof translated === 'object', `${path} must be an object`);
  const referenceRecord = reference as Record<string, unknown>;
  const translatedRecord = translated as Record<string, unknown>;
  assert.deepEqual(Object.keys(translatedRecord).sort(), Object.keys(referenceRecord).sort(), path);
  for (const [key, value] of Object.entries(referenceRecord)) {
    assertSameShape(value, translatedRecord[key], path ? `${path}.${key}` : key);
  }
}

test('language switch selects English and Simplified Chinese catalogs', () => {
  assert.deepEqual(SUPPORTED_LANGUAGES, ['zh-cn', 'en']);
  assert.equal(getStrings('en').sidebar.searchPlaceholder, 'Search content...');
  assert.equal(getStrings('zh-cn').sidebar.searchPlaceholder, '搜索内容……');
  assert.equal(getTranslationCatalog('en').htmlLang, 'en');
  assert.equal(getTranslationCatalog('zh-cn').htmlLang, 'zh-CN');
});

test('configured language is used by default', () => {
  assert.strictEqual(getStrings(), getStrings(SITE_LANGUAGE));
  assert.strictEqual(getTranslationCatalog(), getTranslationCatalog(SITE_LANGUAGE));
});

test('translation templates preserve dynamic values in either language', () => {
  for (const language of SUPPORTED_LANGUAGES) {
    const summary = interpolateString(TRANSLATIONS[language].frontpage.hero.articleSummary, {
      total: '12',
      shown: '5',
    });
    assert.ok(summary.includes('12'));
    assert.ok(summary.includes('5'));
    assert.ok(!summary.includes('{total}'));
    assert.ok(!summary.includes('{shown}'));
  }
});

test('generated compilation error pages use the configured language', () => {
  const output = generatePage({
    content: '',
    title: 'Example',
    createdAt: '',
    lastUpdatedAt: '',
    authors: [],
    compileError: 'details',
  });
  assert.ok(output.includes(getStrings().code.compileError));
  assert.ok(output.includes(`${SITE_TITLE_BASE} | Example`));
  assert.ok(!output.includes(`Example | ${SITE_TITLE_BASE}`));
  assert.ok(!output.includes('compile erro'));
});

test('site index title is not duplicated', () => {
  const output = generatePage({
    content: '',
    title: SITE_TITLE_BASE,
    createdAt: '',
    lastUpdatedAt: '',
    authors: [],
  });
  assert.ok(!output.includes(`${SITE_TITLE_BASE} | ${SITE_TITLE_BASE}`));
});

test('every translation has the same complete, non-empty shape as English', () => {
  for (const language of SUPPORTED_LANGUAGES) {
    assertSameShape(TRANSLATIONS.en, TRANSLATIONS[language], language);
  }
});
