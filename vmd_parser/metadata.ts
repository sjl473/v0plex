import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { FrontMatterAttributes } from './types';

/** All frontmatter fields are optional; tags belong to v0plex.yaml instead. */
export function validateFrontmatter(attributes: FrontMatterAttributes, filePath: string): void {
  const allowed = new Set(['title', 'authors', 'created_at', 'last_updated_at']);
  const extra = Object.keys(attributes).filter(field => !allowed.has(field));
  if (extra.length) throw new Error(`${filePath}: unexpected frontmatter fields: ${extra.join(', ')}`);
  if (attributes.title != null && (typeof attributes.title !== 'string' || !attributes.title.trim())) {
    throw new Error(`${filePath}: title must be a non-empty string when present`);
  }
  if (attributes.authors != null) {
    if (!Array.isArray(attributes.authors)) throw new Error(`${filePath}: authors must be a sequence`);
    for (const author of attributes.authors) {
      if (!author || typeof author !== 'object' || typeof author.name !== 'string' || !author.name.trim()) {
        throw new Error(`${filePath}: each author needs a name`);
      }
      if (author.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(author.email)) {
        throw new Error(`${filePath}: invalid email for author ${author.name}`);
      }
      if (author.github && !/^https?:\/\//.test(author.github)) {
        throw new Error(`${filePath}: GitHub must be an HTTP(S) URL for author ${author.name}`);
      }
      const fields = Object.keys(author).filter(field => !['name', 'email', 'github'].includes(field));
      if (fields.length) throw new Error(`${filePath}: unknown author fields: ${fields.join(', ')}`);
    }
  }
  for (const field of ['created_at', 'last_updated_at'] as const) {
    const value = attributes[field];
    if (value != null && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(`${filePath}: ${field} must be YYYY-MM-DD when provided`);
    }
  }
}

/** Use a manual date first, then the Markdown file's Git history, then today. */
export function resolveDate(
  value: string | undefined,
  filePath: string,
  contentRoot: string,
  type: 'earliest' | 'latest'
): string {
  if (value) return value;
  try {
    const args = ['log', '--format=%cd', '--date=format:%Y-%m-%d'];
    if (type === 'earliest') args.push('--follow');
    if (type === 'latest') args.push('-1');
    args.push('--', path.relative(contentRoot, filePath));
    const result = execFileSync('git', args, { cwd: contentRoot, encoding: 'utf8' }).trim();
    const lines = result.split('\n').filter(Boolean);
    const date = type === 'earliest' ? lines.at(-1) : lines[0];
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  } catch {
    // No repository or no record for this Markdown file: use the build date.
  }
  return new Date().toISOString().slice(0, 10);
}
