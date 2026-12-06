import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CONTENT_SOURCE_CONFIG } from '../config/content-source.server';

/** Synchronize the configured content repository. YAML selects all articles. */
export function syncContentRepository(projectRoot: string): void {
  const target = path.join(projectRoot, 'dev');
  const source = CONTENT_SOURCE_CONFIG;

  if (source.USE_LOCAL_GIT) {
    const localPath = source.LOCAL_GIT_CONFIG.PATH;
    if (!localPath) throw new Error('LOCAL_GIT_MOUNT_TARGET is required in local mode');
    const absoluteSource = path.resolve(localPath);
    if (absoluteSource === target || !fs.existsSync(absoluteSource) || !fs.statSync(absoluteSource).isDirectory()) {
      throw new Error(`Local content repository is not a directory: ${absoluteSource}`);
    }
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(absoluteSource, target, { recursive: true, force: true });
    return;
  }

  const { REPO_URL, BRANCH } = source.GIT_CONFIG;
  if (!REPO_URL) throw new Error('GIT_REPO_URL is required in remote mode');
  if (!BRANCH) throw new Error('GIT_BRANCH is required in remote mode');
  fs.rmSync(target, { recursive: true, force: true });
  execFileSync('git', ['clone', '--depth', '1', '--branch', BRANCH, REPO_URL, target], {
    cwd: projectRoot,
    stdio: 'inherit'
  });
}
