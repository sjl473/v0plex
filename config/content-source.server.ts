/**
 * Build-time content source configuration. This module is server-only and must
 * never be imported by browser code. Only the selected source mode is required.
 */
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`[config] Required environment variable "${key}" is not set. Check .env.`);
  }
  return value;
}

const useLocalGit = requireEnv('USE_LOCAL_GIT') === 'true';

export const CONTENT_SOURCE_CONFIG = {
  GIT_CONFIG: {
    REPO_URL: useLocalGit ? (process.env.GIT_REPO_URL || '') : requireEnv('GIT_REPO_URL'),
    BRANCH: useLocalGit ? (process.env.GIT_BRANCH || '') : requireEnv('GIT_BRANCH'),
  },
  USE_LOCAL_GIT: useLocalGit,
  LOCAL_GIT_CONFIG: {
    // Host path in local development, bind-mount target in Docker.
    PATH: useLocalGit ? requireEnv('LOCAL_GIT_MOUNT_TARGET') : (process.env.LOCAL_GIT_MOUNT_TARGET || ''),
  },
} as const;

export type ContentSourceConfig = typeof CONTENT_SOURCE_CONFIG;
