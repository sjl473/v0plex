import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { AuthorInfo, FrontMatterAttributes } from '../vmd_parser/types';

/** All frontmatter fields are optional; tags belong to v0plex.yaml instead. */
export function validateFrontmatter(attributes: FrontMatterAttributes, filePath: string): void {
  const allowed = new Set(['title', 'authors', 'created_at', 'last_updated_at']);
  const extra = Object.keys(attributes).filter(field => !allowed.has(field));
  if (extra.length) throw new Error(`${filePath}: unexpected frontmatter fields: ${extra.join(', ')}`);
  if (attributes.title != null && (typeof attributes.title !== 'string' || !attributes.title.trim())) {
    throw new Error(`${filePath}: title must be a non-empty string when present`);
  }
  if (attributes.authors != null && attributes.authors !== 'git' && attributes.authors !== 'default') {
    if (!Array.isArray(attributes.authors)) throw new Error(`${filePath}: authors must be a sequence, git, or default`);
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
    if (value != null && value !== 'git' && value !== 'default' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(`${filePath}: ${field} must be YYYY-MM-DD, git, or default`);
    }
  }
}

function readGitHistory(filePath: string, contentRoot: string, field: string): string {
  try {
    return execFileSync('git', [
      'log',
      '--follow',
      '--format=%cd%x09%an%x09%ae',
      '--date=format:%Y-%m-%d',
      '--',
      path.relative(contentRoot, filePath),
    ], { cwd: contentRoot, encoding: 'utf8' }).trim();
  } catch (cause) {
    throw new Error(`${filePath}: ${field} requires a Git repository and a committed Markdown file`, { cause });
  }
}

function parseHistory(history: string, filePath: string, field: string) {
  const entries = history.split('\n').filter(Boolean).map(line => {
    const [date, name, email] = line.split('\t');
    return { date, name, email };
  });
  if (entries.length === 0 || entries.some(entry => !entry.date || !entry.name)) {
    throw new Error(`${filePath}: ${field} requires Git history; commit the Markdown file first`);
  }
  return entries;
}

/** Manual dates win. git, default, and omitted values all require Git history. */
export function resolveDate(
  value: string | undefined,
  filePath: string,
  contentRoot: string,
  type: 'earliest' | 'latest'
): string {
  if (value && value !== 'git' && value !== 'default') return value;
  const field = type === 'earliest' ? 'created_at' : 'last_updated_at';
  const history = readGitHistory(filePath, contentRoot, field);
  const entries = parseHistory(history, filePath, field);
  return type === 'earliest' ? entries.at(-1)!.date : entries[0].date;
}

/** Manual author arrays win. git, default, and omitted values all use commit authors. */
export function resolveAuthors(
  value: FrontMatterAttributes['authors'],
  filePath: string,
  contentRoot: string,
): AuthorInfo[] {
  if (Array.isArray(value)) return value;
  const history = readGitHistory(filePath, contentRoot, 'authors');
  const entries = parseHistory(history, filePath, 'authors');
  const authors: AuthorInfo[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    const key = `${entry.name}\0${entry.email}`;
    if (seen.has(key)) continue;
    seen.add(key);
    authors.push({ name: entry.name, ...(entry.email ? { email: entry.email } : {}) });
  }
  return authors;
}
