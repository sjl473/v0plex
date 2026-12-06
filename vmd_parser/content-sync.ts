import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CONTENT_SOURCE_CONFIG } from '../config/content-source.server';

/** Synchronize the configured content source. YAML selects all articles. */
export function syncContentRepository(projectRoot: string): void {
  const target = path.join(projectRoot, 'dev');
  const source = CONTENT_SOURCE_CONFIG;

  fs.rmSync(target, { recursive: true, force: true });
  if (source.CONTENT_SOURCE === 'local-folder') {
    const localPath = source.LOCAL_FOLDER_CONFIG.PATH;
    if (!localPath) throw new Error('LOCAL_FOLDER_PATH is required in Local folder mode');
    const absoluteSource = path.resolve(localPath);
    if (absoluteSource === target || !fs.existsSync(absoluteSource) || !fs.statSync(absoluteSource).isDirectory()) {
      throw new Error(`Local folder is not a directory: ${absoluteSource}`);
    }
    fs.cpSync(absoluteSource, target, { recursive: true, force: true });
    return;
  }

  const { REPO_URL, BRANCH } = source.GIT_CONFIG;
  if (!REPO_URL) throw new Error('GIT_REPO_URL is required in Git mode');
  if (!BRANCH) throw new Error('GIT_BRANCH is required in Git mode');
  // Full history is required for created_at, last_updated_at, and authors metadata.
  execFileSync('git', ['clone', '--branch', BRANCH, REPO_URL, target], {
    cwd: projectRoot,
    stdio: 'inherit'
  });
}
