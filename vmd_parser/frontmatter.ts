import matter from 'gray-matter';
import type { FrontMatterAttributes, ParseResult } from './types';


/** Single frontmatter implementation shared by compilation, search and downloads. */
export function parseFrontmatterDocument(content: string): ParseResult {
  if (!content.startsWith('---')) {
    return { attributes: {}, body: content, frontmatterLineCount: 0 };
  }

  const parsed = matter(content);
  const attributes = { ...parsed.data } as FrontMatterAttributes;
  for (const field of ['created_at', 'last_updated_at'] as const) {
    const value: unknown = attributes[field];
    if (value instanceof Date) attributes[field] = value.toISOString().slice(0, 10);
  }

  const prefix = content.slice(0, content.length - parsed.content.length);
  const delimiterEnd = prefix.replace(/\r?\n$/, '');
  const frontmatterLineCount = delimiterEnd
    ? delimiterEnd.split('\n').length
    : 0;

  return {
    attributes,
    body: parsed.content,
    frontmatterLineCount
  };
}
