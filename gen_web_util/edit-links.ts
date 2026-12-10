import { EDIT_THIS_PAGE_URL } from '../config/min-site.config';

/** Append a repository-relative Markdown path to the configured edit URL prefix. */
export function createEditUrl(
  mdPath: string,
  prefix: string = EDIT_THIS_PAGE_URL,
): string | undefined {
  const base = prefix.trim().replace(/\/+$/, '');
  if (!base) return undefined;

  const sourcePath = mdPath.replace(/^dev[\\/]/, '').split(/[\\/]/).filter(Boolean);
  if (sourcePath.length === 0 || sourcePath.some(segment => segment === '..')) {
    return undefined;
  }

  const file = sourcePath.map(encodeURIComponent).join('/');
  return `${base}/${file}`;
}
