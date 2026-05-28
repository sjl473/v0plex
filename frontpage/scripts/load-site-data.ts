#!/usr/bin/env tsx
/**
 * load-site-data.ts
 *
 * 读取 v0plex 的 site-data.json，解析目录结构，
 * 生成供 frontpage 消费的 articles.json / categories.json / tags.json
 */

import fs from "fs";
import path from "path";

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------
const projectRoot = path.resolve(__dirname, "..");
const sourceJson = path.resolve(projectRoot, "../public/vmdjson/site-data.json");
const outDir = path.resolve(projectRoot, "src/data");

const outArticles = path.join(outDir, "articles.json");
const outCategories = path.join(outDir, "categories.json");
const outTags = path.join(outDir, "tags.json");

// ---------------------------------------------------------------------------
// Types (mirrored from site-data.json)
// ---------------------------------------------------------------------------
interface NavItem {
  title: string;
  type?: "folder" | "page";
  path?: string;
  hash?: string;
  locale?: string;
  category?: string;
  tags?: string[];
  createdAt?: string;
  lastUpdatedAt?: string;
  children?: NavItem[];
  languageLinks?: Record<string, string>;
  folderPath?: string;
}

interface SiteData {
  navigation: NavItem[];
  categories?: Record<string, Record<string, string>>;
}

interface Article {
  title: string;
  path: string;
  hash: string;
  locale: string;
  category: string;
  tags: string[];
  createdAt: string;
  lastUpdatedAt: string;
  folderPath: string;
}

interface CategoryGroup {
  name: string;
  articles: Article[];
}

interface TagGroup {
  name: string;
  articles: Article[];
}

// ---------------------------------------------------------------------------
// Collect all leaf pages recursively
// ---------------------------------------------------------------------------
function collectArticles(nodes: NavItem[], parentFolder: string = ""): Article[] {
  const urlPrefix = process.env.URL_PREFIX || "";
  const results: Article[] = [];
  for (const node of nodes) {
    if (node.type === "page" && node.path) {
      let fullPath = node.path;
      if (!fullPath.endsWith("/")) fullPath += "/";
      const category = node.category || "";
      if (urlPrefix && category) {
        fullPath = `/${urlPrefix}/${category}${fullPath}`;
      } else if (urlPrefix) {
        fullPath = `/${urlPrefix}${fullPath}`;
      } else if (category) {
        fullPath = `/${category}${fullPath}`;
      }
      results.push({
        title: node.title,
        path: fullPath,
        hash: node.hash || "",
        locale: node.locale || "en",
        category: category,
        tags: Array.isArray(node.tags) ? node.tags : [],
        createdAt: node.createdAt || "",
        lastUpdatedAt: node.lastUpdatedAt || "",
        folderPath: node.folderPath || parentFolder || "",
      });
    }
    if (node.children && node.children.length > 0) {
      const folder = node.title || parentFolder;
      results.push(...collectArticles(node.children, folder));
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Group by category
// ---------------------------------------------------------------------------
function groupByCategory(articles: Article[]): CategoryGroup[] {
  const map = new Map<string, Article[]>();
  for (const a of articles) {
    const key = a.category || "Uncategorized";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(a);
  }
  return Array.from(map.entries())
    .map(([name, articles]) => ({ name, articles }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Group by tag
// ---------------------------------------------------------------------------
function groupByTag(articles: Article[]): TagGroup[] {
  const map = new Map<string, Article[]>();
  for (const a of articles) {
    if (a.tags.length === 0) {
      const key = "untagged";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    } else {
      for (const tag of a.tags) {
        if (!map.has(tag)) map.set(tag, []);
        map.get(tag)!.push(a);
      }
    }
  }
  return Array.from(map.entries())
    .map(([name, articles]) => ({ name, articles }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  if (!fs.existsSync(sourceJson)) {
    console.error(`[load-site-data] Source file not found: ${sourceJson}`);
    console.error("[load-site-data] Please make sure v0plex has generated site-data.json first.");
    process.exit(1);
  }

  const raw = fs.readFileSync(sourceJson, "utf-8");
  const data: SiteData = JSON.parse(raw);

  const articles = collectArticles(data.navigation || []);
  const categories = groupByCategory(articles);
  const tags = groupByTag(articles);

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outArticles, JSON.stringify(articles, null, 2));
  fs.writeFileSync(outCategories, JSON.stringify(categories, null, 2));
  fs.writeFileSync(outTags, JSON.stringify(tags, null, 2));

  const categoryNamesPath = path.join(outDir, "category-names.json");
  fs.writeFileSync(categoryNamesPath, JSON.stringify(data.categories || {}, null, 2));

  console.log(`[load-site-data] Generated:`);
  console.log(`  - articles:   ${articles.length} items -> ${path.relative(projectRoot, outArticles)}`);
  console.log(`  - categories: ${categories.length} groups -> ${path.relative(projectRoot, outCategories)}`);
  console.log(`  - tags:       ${tags.length} groups -> ${path.relative(projectRoot, outTags)}`);
}

main();
