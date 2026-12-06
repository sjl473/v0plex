import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { resolveDate } from '../../vmd_parser/metadata';

function commit(root: string, date: string): void {
  const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  execFileSync('git', ['add', 'article.md'], { cwd: root, env });
  execFileSync('git', ['commit', '-m', `update ${date}`], { cwd: root, env });
}

test('dates resolve manually, then from Markdown Git history, then the build date', () => {
  const root = fs.mkdtempSync('/tmp/opencode/vmd-git-');
  execFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Fixture Author'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'fixture@example.com'], { cwd: root });
  const file = path.join(root, 'article.md');
  fs.writeFileSync(file, '# First\n');
  commit(root, '2024-01-02T03:04:05Z');
  fs.writeFileSync(file, '# Second\n');
  commit(root, '2025-02-03T04:05:06Z');

  assert.equal(resolveDate(undefined, file, root, 'earliest'), '2024-01-02');
  assert.equal(resolveDate(undefined, file, root, 'latest'), '2025-02-03');
  assert.equal(resolveDate('2020-05-06', file, root, 'latest'), '2020-05-06');

  const untracked = path.join(root, 'untracked.md');
  fs.writeFileSync(untracked, '# No history\n');
  const fallback = resolveDate(undefined, untracked, root, 'latest');
  assert.match(fallback, /^\d{4}-\d{2}-\d{2}$/);
});
