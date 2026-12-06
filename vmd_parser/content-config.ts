import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export const CONTENT_CONFIG_FILENAME = 'v0plex.yaml';

export interface ContentArticleConfig {
  /** Category-relative Markdown or TSX source path. */
  path: string;
  /** Small labels attached to this article; order is preserved. */
  tags: string[];
}

export interface ContentCategoryConfig {
  /** Human-readable category name used by navigation and the frontpage. */
  name: string;
  /** Repository-relative path containing this category's complete article tree. */
  path: string;
  /** YAML order is the navigation/rendering order. */
  articles: ContentArticleConfig[];
}

export interface ContentConfig {
  categories: Record<string, ContentCategoryConfig>;
}

function safeRelativePath(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} requires a repository-relative path`);
  }
  const normalized = value.trim().replaceAll('\\', '/').replace(/\/+$/, '');
  if (path.posix.isAbsolute(normalized) || normalized.split('/').includes('..')) {
    throw new Error(`${field} must stay inside the content repository`);
  }
  return normalized;
}

function parseTags(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) throw new Error(`${field} requires a tags sequence`);
  const tags = value.map((tag: unknown) => {
    if (typeof tag !== 'string' || !tag.trim()) {
      throw new Error(`${field} tag labels must be non-empty strings`);
    }
    return tag.trim();
  });
  if (new Set(tags).size !== tags.length) throw new Error(`${field} tag labels must be unique`);
  return tags;
}

export function parseContentConfig(source: string): ContentConfig {
  const value = parse(source) as any;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('v0plex.yaml must contain a mapping');
  }
  if (!value.categories || typeof value.categories !== 'object' || Array.isArray(value.categories)) {
    throw new Error('v0plex.yaml: categories must be a mapping');
  }

  const categories: Record<string, ContentCategoryConfig> = {};
  const idPattern = /^[\p{L}\p{N}_-]+$/u;
  for (const [id, category] of Object.entries(value.categories as Record<string, any>)) {
    if (!idPattern.test(id)) throw new Error(`Invalid category id: ${id}`);
    if (!category || typeof category !== 'object' || Array.isArray(category)) {
      throw new Error(`Category ${id} must contain name, path, and articles`);
    }
    if (typeof category.name !== 'string' || !category.name.trim()) {
      throw new Error(`Category ${id} requires a display name`);
    }
    if (!Array.isArray(category.articles) || category.articles.length === 0) {
      throw new Error(`Category ${id} requires a non-empty articles sequence`);
    }

    const articlePaths = new Set<string>();
    const articles = category.articles.map((article: any, index: number) => {
      const field = `Category ${id} article ${index + 1}`;
      if (!article || typeof article !== 'object' || Array.isArray(article)) {
        throw new Error(`${field} must contain path and tags`);
      }
      const articlePath = safeRelativePath(article.path, `${field}.path`);
      if (!/\.(md|mdx)$/i.test(articlePath)) {
        throw new Error(`${field} path must end in .md or .mdx`);
      }
      if (articlePaths.has(articlePath)) throw new Error(`Duplicate article path: ${articlePath}`);
      articlePaths.add(articlePath);
      return { path: articlePath, tags: parseTags(article.tags, field) };
    });

    categories[id] = {
      name: category.name.trim(),
      path: safeRelativePath(category.path, `Category ${id}.path`),
      articles
    };
  }

  return { categories };
}

export function readContentConfig(root: string): ContentConfig {
  return parseContentConfig(fs.readFileSync(path.join(root, CONTENT_CONFIG_FILENAME), 'utf8'));
}
