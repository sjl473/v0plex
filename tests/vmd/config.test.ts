import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

const projectRoot = path.resolve(__dirname, '../..');
const tsx = path.join(projectRoot, 'node_modules/.bin/tsx');

function runConfig(module: string, expression: string, overrides: Record<string, string>) {
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'test', ...overrides };
  if (!('GIT_REPO_URL' in overrides)) delete env.GIT_REPO_URL;
  if (!('GIT_BRANCH' in overrides)) delete env.GIT_BRANCH;
  if (!('USE_LOCAL_GIT' in overrides)) delete env.USE_LOCAL_GIT;
  if (!('LOCAL_GIT_MOUNT_TARGET' in overrides)) delete env.LOCAL_GIT_MOUNT_TARGET;
  return spawnSync(tsx, ['-e', `import { ${expression} } from './${module}'; console.log(JSON.stringify(${expression}))`], {
    cwd: projectRoot,
    env,
    encoding: 'utf8'
  });
}

test('shared browser config loads without any Git environment variables', () => {
  const result = runConfig('config/min-site.config', 'SITE_TITLE_BASE', {});
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout), 'clpm-wiki');
});

test('remote Git mode reads repository and branch from the build environment', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    GIT_REPO_URL: 'https://example.com/repository.git',
    GIT_BRANCH: 'main',
    USE_LOCAL_GIT: 'false'
  });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.GIT_CONFIG.REPO_URL, 'https://example.com/repository.git');
  assert.equal(config.GIT_CONFIG.BRANCH, 'main');
  assert.equal(config.USE_LOCAL_GIT, false);
});

test('local-path mode reads the bind-mount/local path from the build environment', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    USE_LOCAL_GIT: 'true',
    LOCAL_GIT_MOUNT_TARGET: '/workspace/v0plex-markdown'
  });
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.USE_LOCAL_GIT, true);
  assert.equal(config.LOCAL_GIT_CONFIG.PATH, '/workspace/v0plex-markdown');
});

test('local-path mode rejects a missing content path without requiring remote Git settings', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    USE_LOCAL_GIT: 'true'
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /LOCAL_GIT_MOUNT_TARGET/);
  assert.doesNotMatch(result.stderr, /GIT_REPO_URL/);
});

test('server-only config still rejects a missing remote repository during Docker/build loading', () => {
  const result = runConfig('config/content-source.server', 'CONTENT_SOURCE_CONFIG', {
    GIT_BRANCH: 'main',
    USE_LOCAL_GIT: 'false',
    LOCAL_GIT_MOUNT_TARGET: '/unused'
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /GIT_REPO_URL/);
});
