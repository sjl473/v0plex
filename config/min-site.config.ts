/**
 * min-site.config.ts - User-editable site settings.
 *
 * Edit this file instead of site.config.ts for common browser-safe changes:
 * default/enabled languages, edit URL, title, favicon. Content source settings
 * live in content-source.server.ts because they are only used during builds.
 */

export const EDIT_THIS_PAGE_URL = '';

export const SITE_TITLE_BASE = 'clpm-wiki';

export const SITE_METADATA = {
  title: SITE_TITLE_BASE,
  icons: {
    icon: '/eximbank-rect.svg',
  },
} as const;
