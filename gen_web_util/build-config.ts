import {
  SITE_DATA_FILENAME,
  TAGGED_TITLES_FILENAME,
  URL_PREFIX,
  URL_PREFIX_PATH,
  VMD_CODE_DIR_NAME,
  VMD_IMAGE_DIR_NAME,
  VMD_JSON_DIR_NAME,
} from '../config/site.config';
import { getCategorySlug } from './category-slug';

const category = process.env.VMD_CATEGORY || '';
const categorySlug = category ? getCategorySlug(category) : '';
const baseParts = [process.env.URL_PREFIX || '', categorySlug].filter(Boolean);
const basePath = baseParts.length > 0 ? `/${baseParts.join('/')}` : '';

/** Paths used only by the build-time web generator. */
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
  IMAGE_WEB_PREFIX: `${basePath}/${VMD_IMAGE_DIR_NAME}/`,
} as const;
