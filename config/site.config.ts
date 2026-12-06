/**
 * site.config.ts - Site-wide configuration.
 *
 * User-editable browser-safe settings (default language, enabled languages,
 * site title, edit URL, favicon) are imported from min-site.config.ts and
 * re-exported here for backward compatibility.
 */

import {
  EDIT_THIS_PAGE_URL,
  SITE_METADATA,
  SITE_TITLE_BASE,
} from './min-site.config';
import { getCategorySlug } from '../vmd_parser/category-slug';

// Re-export for backward compatibility — existing importers can still use @/config/site.config
export {
  EDIT_THIS_PAGE_URL,
  SITE_METADATA,
  SITE_TITLE_BASE,
};

// URL / path constants
export const URL_PREFIX = 'page';
export const URL_PREFIX_PATH = `/${URL_PREFIX}`;

// VMD Directory names (without slashes)
export const VMD_CODE_DIR_NAME = 'vmdcode';
export const VMD_IMAGE_DIR_NAME = 'vmdimage';
export const VMD_JSON_DIR_NAME = 'vmdjson';

// Build-time basePath from env (vmd_parser / next build context)
const buildTimeBase = (() => {
    const prefix = process.env.URL_PREFIX || '';
    const cat = process.env.VMD_CATEGORY || '';
    const categorySlug = cat ? getCategorySlug(cat) : '';
    const parts = [prefix, categorySlug].filter(Boolean);
    return parts.length > 0 ? '/' + parts.join('/') : '';
})();

// Runtime basePath injected by next.config.mjs (client context)
const runtimeBase = process.env.NEXT_PUBLIC_BASE_PATH || '';

// Use build-time base if available, otherwise runtime base
const BASE_PATH = buildTimeBase || runtimeBase;

// VMD Web paths (with slashes, including basePath)
export const VMD_CODE_PATH = `${BASE_PATH}/${VMD_CODE_DIR_NAME}/`;
export const VMD_IMAGE_PATH = `${BASE_PATH}/${VMD_IMAGE_DIR_NAME}/`;
export const VMD_JSON_PATH = `${BASE_PATH}/${VMD_JSON_DIR_NAME}/`;

// Site data filename
export const SITE_DATA_FILENAME = 'site-data.json';
export const TAGGED_TITLES_FILENAME = 'tagged-titles.json';

export const LAYOUT_CONFIG = {
  SIDEBAR_WIDTH: 416,
LEFT_CONTENT_OFFSET: {
  pc: '1.25rem',      // PC layout (≥1025px)
  tablet: '1rem',     // Tablet layout (601px-1024px)
  mobile: '1rem'      // Mobile layout (≤600px) - aligned with hamburger button
}
} as const;

export const SITE_CONFIG = {
  URL_PREFIX: URL_PREFIX_PATH,
  OUT_DIR: URL_PREFIX,
  DATA_PATHS: {
    SITE_DATA: `${VMD_JSON_PATH}${SITE_DATA_FILENAME}`,
    VMD_CODE: VMD_CODE_PATH,
    VMD_IMAGE: VMD_IMAGE_PATH,
    VMD_JSON: VMD_JSON_PATH,
  },
  BUILD_DATE: process.env.NEXT_PUBLIC_BUILD_DATE || new Date().toISOString(),
} as const;


// VMD parser build settings
export const BUILD_CONFIG = {
  PUBLIC_DIR: 'public',
  APP_DIR: 'app',
  OUT_DIR: URL_PREFIX,
  VMD_CODE_DIR: VMD_CODE_DIR_NAME,
  VMD_IMAGE_DIR: VMD_IMAGE_DIR_NAME,
  VMD_JSON_DIR: VMD_JSON_DIR_NAME,
  URL_PREFIX: URL_PREFIX_PATH,
  EXCLUDED_DIRS: ['node_modules', 'libs', 'vmd', 'dist', 'build', '.git', '.idea', 'assets', 'images', URL_PREFIX] as string[],
  SITE_DATA_JSON: SITE_DATA_FILENAME,
  TAGGED_TITLES_JSON: TAGGED_TITLES_FILENAME,
  COMPONENT_IMPORT_PATH: '@/components/vmd/vmdimporter',
  IMAGE_WEB_PREFIX: VMD_IMAGE_PATH,
} as const;

// Allowed frontmatter tag values
export const TAGS_CONFIG = {
  tags: [
    'Documentation'
  ] as string[],
} as const;

export interface SiteStrings {
  sidebar: {
    searchPlaceholder: string;
    searchResults: string;
    noResults: string;
    hits: string;
    collapse: string;
    expand: string;
    clearSearch: string;
    allPosts: string;
    catalog: string;
    index: string;
  };
  header: {
    siteTitle: string;
    switchToDark: string;
    switchToLight: string;
  };
  footer: {
    siteName: string;
  };
  pageNav: {
    home: string;
    previousPage: string;
    nextPage: string;
    none: string;
  };
  toc: {
    onThisPage: string;
    noHeadings: string;
  };
  codeBlock: {
    copyCode: string;
    from: string;
  };
  boxes: {
    infoDefault: string;
    warningDefault: string;
    successDefault: string;
    errorDefault: string;
  };
  code: {
    loading: string;
    error: string;
  };
  postModal: {
    zoomBack: string;
    previousImage: string;
    nextImage: string;
    previous: string;
    next: string;
  };
  pageMeta: {
    created: string;
    updated: string;
    author: string;
    timeLabel: string;
  };
  editThisPage: {
    label: string;
  };
  tablePagination: {
    itemsPerPage: string;
    previous: string;
    next: string;
  };
  breadcrumb: {
    label: string;
  };
  tagsLabel: string;
}

export const EN_STRINGS: SiteStrings = {
  sidebar: {
    searchPlaceholder: 'Search content...',
    searchResults: 'Search results',
    noResults: 'No search results',
    hits: 'matches',
    collapse: 'Collapse',
    expand: 'Expand',
    clearSearch: 'Clear search',
    allPosts: 'All articles',
    catalog: 'Contents',
    index: 'Home',
  },
  header: {
    siteTitle: 'v0plex',
    switchToDark: 'Switch to dark mode',
    switchToLight: 'Switch to light mode',
  },
  footer: {
    siteName: 'v0plex',
  },
  pageNav: {
    home: 'Home',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    none: 'None',
  },
  toc: {
    onThisPage: 'On this page',
    noHeadings: 'No headings',
  },
  codeBlock: {
    copyCode: 'Copy code',
    from: 'Source',
  },
  boxes: {
    infoDefault: 'Info: ',
    warningDefault: 'Warning: ',
    successDefault: 'Success: ',
    errorDefault: 'Error: ',
  },
  code: {
    loading: 'Loading code...',
    error: 'Failed to load code',
  },
  postModal: {
    zoomBack: 'Close zoom',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    previous: 'Previous',
    next: 'Next',
  },
  pageMeta: {
    created: 'Created',
    updated: 'Updated',
    author: 'Author: ',
    timeLabel: 'Date: ',
  },
  editThisPage: {
    label: 'Edit this page',
  },
  tablePagination: {
    itemsPerPage: 'Rows',
    previous: 'Previous page',
    next: 'Next page',
  },
  breadcrumb: {
    label: 'Location:',
  },
  tagsLabel: 'Tags: ',
};

export function getStrings(): SiteStrings {
  return EN_STRINGS;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function interpolateString(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] || match);
}

// EDIT_THIS_PAGE_URL, SITE_TITLE_BASE and SITE_METADATA are now managed in min-site.config.ts

export function getPageTitle(articleTitle?: string): string {
  return articleTitle ? `${articleTitle} | ${SITE_TITLE_BASE}` : SITE_TITLE_BASE;
}
