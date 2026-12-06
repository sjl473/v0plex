import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

const projectRoot = path.resolve(__dirname, '../..');
const tsx = path.join(projectRoot, 'node_modules/.bin/tsx');

function runConfig(module: string, expression: string, overrides: Record<string, string>) {
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'test', ...overrides };
  for (const key of [
    'CONTENT_SOURCE',
    'GIT_REPO_URL',
    'GIT_BRANCH',
    'LOCAL_FOLDER_PATH',
    'V0PLEX_DOCKER',
  ]) {
    if (!(key in overrides)) delete env[key];
  }
  return spawnSync(tsx, ['-e', `import { ${expression} } from './${module}'; console.log(JSON.stringify(${expression}))`], {
    cwd: projectRoot,
    env,
    encoding: 'utf8'
  });
}

test('shared browser config loads without content source environment variables', () => {
  const result = runConfig('config/min-site.config', 'SITE_TITLE_BASE', {});
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout), 'v0plex');
});

test('Git mode reads repository and branch', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'git',
    GIT_REPO_URL: 'https://example.com/repository.git',
    GIT_BRANCH: 'main'
  });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.CONTENT_SOURCE, 'git');
  assert.equal(config.GIT_CONFIG.REPO_URL, 'https://example.com/repository.git');
  assert.equal(config.GIT_CONFIG.BRANCH, 'main');
});

test('Local folder mode reads the host content path', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'local-folder',
    LOCAL_FOLDER_PATH: '/workspace/v0plex-markdown'
  });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.CONTENT_SOURCE, 'local-folder');
  assert.equal(config.LOCAL_FOLDER_CONFIG.PATH, '/workspace/v0plex-markdown');
});

test('Docker Local folder mode reads the staged content directory', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'local-folder',
    LOCAL_FOLDER_PATH: '/host/path/is/not/used/in/container',
    V0PLEX_DOCKER: 'true'
  });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.LOCAL_FOLDER_CONFIG.PATH, '/content');
});

test('Local folder mode rejects a missing content path without requiring remote Git settings', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'local-folder'
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /LOCAL_FOLDER_PATH/);
  assert.doesNotMatch(result.stderr, /GIT_REPO_URL/);
});

test('Git mode rejects a missing remote repository', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'git',
    GIT_BRANCH: 'main',
    LOCAL_FOLDER_PATH: '/unused'
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /GIT_REPO_URL/);
});

test('invalid content source names are rejected', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    CONTENT_SOURCE: 'local-git'
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /local-folder/);
});
