/** Build-time content source configuration. Server-only; never import from browser code. */
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`[config] Required environment variable "${key}" is not set. Check .env.`);
  }
  return value;
}

const contentSource = process.env.CONTENT_SOURCE || 'git';
if (contentSource !== 'local-folder' && contentSource !== 'git') {
  throw new Error('[config] CONTENT_SOURCE must be "local-folder" or "git".');
}
const useRemoteGit = contentSource === 'git';

export const CONTENT_SOURCE_CONFIG = {
  CONTENT_SOURCE: contentSource,
  GIT_CONFIG: {
    REPO_URL: useRemoteGit ? requireEnv('GIT_REPO_URL') : '',
    BRANCH: useRemoteGit ? requireEnv('GIT_BRANCH') : '',
  },
  LOCAL_FOLDER_CONFIG: {
    // Docker stages Local folder content at /content; local exports read the host path.
    PATH: !useRemoteGit
      ? (process.env.V0PLEX_DOCKER === 'true' ? '/content' : requireEnv('LOCAL_FOLDER_PATH'))
      : '',
  },
} as const;

export type ContentSourceConfig = typeof CONTENT_SOURCE_CONFIG;
