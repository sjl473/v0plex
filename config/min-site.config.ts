/**
 * User-editable site settings. Content source settings live separately in
 * content-source.server.ts because they are only used during builds.
 */

import type { SiteLanguage } from './translations';

// Interface language: use 'zh-cn' for Simplified Chinese or 'en' for English.
export const SITE_LANGUAGE: SiteLanguage = 'zh-cn';

// Optional arbitrary edit-URL prefix, including any branch/route your platform needs.
// Example: 'https://git.example.com/team/docs/edit/main'
export const EDIT_THIS_PAGE_URL = 'https://github.com/sjl473/v0plex-markdown/edit/main';

export const SITE_TITLE_BASE = 'clpm-wiki';

export const SITE_AUTHOR = {
  name: 'sjl473',
  email: 'sjl473@outlook.com',
} as const;

export const SITE_METADATA = {
  title: SITE_TITLE_BASE,
} as const;
