/**
 * ============================================================================
 * types.ts - VMD Core Type Definitions
 * ============================================================================
 *
 * This module defines the TypeScript interfaces and types used throughout
 * the VMD (v0plex Markdown) system. These types represent the data structures
 * for parsed content, site navigation, and compilation results.
 *
 * MODULE COMPOSITION
 * ----------------------------------------------------------------------------
 *
 * FrontMatterAttributes ...... Interface for YAML frontmatter metadata from
 *                              markdown files. Includes standard fields like
 *                              title, dates, author, plus extensible key-value
 *                              pairs for custom metadata.
 *
 * ParseResult ................ Bundles the output of frontmatter parsing:
 *                              extracted attributes, remaining body content,
 *                              and line count consumed by frontmatter.
 *
 * ImageReference ............. Simple pair mapping original image filename
 *                              to its hashed counterpart for tracking usage.
 *
 * NavigationNode ............. Recursive tree structure representing the
 *                              site navigation hierarchy. Supports sections,
 *                              folders, and pages with full metadata including
 *                              paths, hashes, custom TSX flags, associated
 *                              code files and images, tags, locale codes, and
 *                              and category-specific tag labels.
 *
 * SiteData ................... Aggregated site-wide metadata including the
 *                              complete navigation tree, all processed images,
 *                              available language codes, and default locale.
 *
 * ProcessedMarkdown .......... Output structure from markdown compilation
 *                              containing transformed HTML, list of generated
 *                              code files, and references to used images.
 *
 * USAGE
 * ----------------------------------------------------------------------------
 *
 * These types are imported across the VMD system for type safety:
 *
 *   import { FrontMatterAttributes, NavigationNode } from './types';
 *
 * ============================================================================
 */

export interface AuthorInfo {
  name: string;
  email?: string;
  github?: string;
}

export interface FrontMatterAttributes {
  title?: string;
  authors?: AuthorInfo[] | 'git' | 'default';
  created_at?: string;
  last_updated_at?: string;
}

export interface ParseResult {
  attributes: FrontMatterAttributes;
  body: string;
  frontmatterLineCount: number;
}

export interface ImageReference {
  originalName: string;
  hashName: string;
}

export interface NavigationNode {
  title: string;
  type: 'page' | 'folder';
  path: string; // The web path /hash
  hash: string;
  mdPath: string; // Relative path to source
  editUrl?: string; // Optional edit URL created from the configured prefix
  tsxPath: string; // Relative path to generated TSX
  codeFiles: { originalPath: string; hashPath: string }[];
  images: { originalName: string; hashPath: string }[];
  tags: string[]; // Tags from v0plex.yaml
  children: NavigationNode[];
  // Category this page belongs to (category mode only)
  category?: string;
  // Article metadata
  createdAt?: string;
  lastUpdatedAt?: string;
  author?: AuthorInfo[];
  // Folder hierarchy path within the category
  folderPath?: string;
}

export interface SiteData {
  navigation: NavigationNode[];
  images: { originalPath: string; hashPath: string }[];
  categories?: Record<string, string>; // categoryKey -> displayName
  tags?: Record<string, Array<{ title: string; path: string }>>;
  taggedTitles?: TaggedTitles;
  categoriesData?: CategoriesData;
}

export interface TaggedTitles {
  [tag: string]: Array<{
    title: string;
    path: string;
    category?: string;
    createdAt?: string;
    lastUpdatedAt?: string;
    author?: AuthorInfo[];
    folderPath?: string;
  }>;
}

export interface CategoriesData {
  [categoryKey: string]: {
    articles: Array<{
      title: string;
      path: string;
      tags?: string[];
      createdAt?: string;
      lastUpdatedAt?: string;
      author?: AuthorInfo[];
      folderPath?: string;
    }>;
  };
}

export interface ProcessedMarkdown {
  html: string;
  title?: string;
  generatedFiles: string[];
  usedImages: ImageReference[];
}

/** Host services supplied by the web generator without making the parser depend on it. */
export interface VmdCompilerHost {
  writeCodeFile(content: string, hash: string): void;
  resolveArticleLink(href: string, currentFile?: string): string | null;
  validateImageExists(imagePath: string, location?: { file?: string }): void;
  processImageAndGetHash(originalPath: string, currentFile?: string): string | null;
  getImageWebPath(hashName: string): string;
}
