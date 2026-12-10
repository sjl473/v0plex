import { SITE_LANGUAGE } from './min-site.config';
import {
  TRANSLATIONS,
  type SiteLanguage,
  type SiteStrings,
  type TranslationCatalog,
} from './translations';

export const URL_PREFIX = 'page';
export const URL_PREFIX_PATH = `/${URL_PREFIX}`;
export const VMD_CODE_DIR_NAME = 'vmdcode';
export const VMD_IMAGE_DIR_NAME = 'vmdimage';
export const VMD_JSON_DIR_NAME = 'vmdjson';
export const SITE_DATA_FILENAME = 'site-data.json';
export const TAGGED_TITLES_FILENAME = 'tagged-titles.json';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const VMD_CODE_PATH = `${basePath}/${VMD_CODE_DIR_NAME}/`;
const VMD_IMAGE_PATH = `${basePath}/${VMD_IMAGE_DIR_NAME}/`;
const VMD_JSON_PATH = `${basePath}/${VMD_JSON_DIR_NAME}/`;

export const LAYOUT_CONFIG = {
  SIDEBAR_WIDTH: 416,
} as const;

/** Browser-safe paths and runtime values used by the rendered site. */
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

export function getTranslationCatalog(language: SiteLanguage = SITE_LANGUAGE): TranslationCatalog {
  return TRANSLATIONS[language];
}

export function getStrings(language: SiteLanguage = SITE_LANGUAGE): SiteStrings {
  return getTranslationCatalog(language).site;
}
