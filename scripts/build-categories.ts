#!/usr/bin/env tsx
/**
 * ============================================================================
 * build-categories.ts - Per-Category Build Orchestrator + Frontpage Builder
 * ============================================================================
 *
 * DIRECTORY DETECTION
 * ----------------------------------------------------------------------------
 *
 *   FLAT MODE:    dev/{en,zh,assets,...}           -> single build to gh-page-output/
 *   CATEGORY MODE: dev/{category_a,category_b}/... -> one build per category
 *                                                  -> output: gh-page-output/<category>/
 *
 * BUILD FLOW
 * ----------------------------------------------------------------------------
 *
 *   For each category:
 *     1. Clean build output (app/page/*, public/vmd*)
 *     2. Run vmd:gen with VMD_CATEGORY=<category>
 *     3. Run next build with VMD_CATEGORY=<category> (distDir: gh-page-output/<category>)
 *     4. Collect navigation from public/vmdjson/site-data.json
 *
 *   After all categories:
 *     5. Merge all collected navigations into one unified site-data.json
 *     6. Generate frontpage/src/data/{articles,categories,tags}.json
 *     7. Build frontpage (Next.js static export) -> frontpage/dist/
 *     8. Copy frontpage/dist/ to gh-page-output/frontpage/
 *
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Use project root (one level up from scripts/)
const projectRoot = path.resolve(__dirname, '..');
const frontpageRoot = path.join(projectRoot, 'frontpage');
const frontpageDataDir = path.join(frontpageRoot, 'src', 'data');
const frontpageDist = path.join(frontpageRoot, 'dist');

// In-memory accumulator for per-category navigation
const allNavigations: any[] = [];

/**
 * Detect whether dev/ is in category mode or flat mode.
 * Returns array of category names, or [''] for flat mode.
 */
function detectCategories(devPath: string): string[] {
  if (!fs.existsSync(devPath)) {
    console.error(`[build-categories] dev/ folder not found: ${devPath}`);
    process.exit(1);
  }

  const supportedLanguages = new Set(['en', 'zh']);
  const entries = fs.readdirSync(devPath, { withFileTypes: true });
  const dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== '.git');

  const categories: string[] = [];
  for (const dir of dirs) {
    const subPath = path.join(devPath, dir.name);
    const subEntries = fs.readdirSync(subPath, { withFileTypes: true });
    const subDirs = subEntries.filter(e => e.isDirectory() && !e.name.startsWith('.'));
    const hasLangFolder = subDirs.some(d => supportedLanguages.has(d.name));
    if (hasLangFolder) {
      categories.push(dir.name);
    }
  }

  return categories.length > 0 ? categories : [''];
}

/**
 * Clean intermediate build artifacts (app/page/*, public/vmdjson, public/vmdimage, public/vmdcode)
 */
function cleanBuildOutput() {
  const cleanPaths = [
    path.join(projectRoot, 'app', 'page'),
    path.join(projectRoot, 'public', 'vmdjson'),
    path.join(projectRoot, 'public', 'vmdimage'),
    path.join(projectRoot, 'public', 'vmdcode'),
  ];
  for (const p of cleanPaths) {
    if (fs.existsSync(p)) {
      fs.rmSync(p, { recursive: true, force: true });
    }
    fs.mkdirSync(p, { recursive: true });
  }
}

/**
 * Collect navigation nodes from the just-built site-data.json
 */
function collectNavigation(category: string) {
  const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');
  if (!fs.existsSync(siteDataPath)) {
    console.warn(`[build-categories] site-data.json not found for category "${category}"`);
    return;
  }

  const raw = fs.readFileSync(siteDataPath, 'utf-8');
  const data = JSON.parse(raw);
  const nav = data.navigation || [];
  allNavigations.push(...nav);
  console.log(`[build-categories] Collected ${nav.length} nav items from "${category || 'flat'}"`);
}

// ---------------------------------------------------------------------------
// Frontpage data generation helpers (mirrors frontpage/scripts/load-site-data.ts)
// ---------------------------------------------------------------------------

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

interface SiteData {
  navigation: NavItem[];
  categories?: Record<string, Record<string, string>>;
}

interface NavItem {
  title: string;
  type?: 'folder' | 'page';
  path?: string;
  hash?: string;
  locale?: string;
  category?: string;
  tags?: string[];
  createdAt?: string;
  lastUpdatedAt?: string;
  children?: NavItem[];
  folderPath?: string;
}

function collectArticles(nodes: NavItem[], parentFolder: string = ''): Article[] {
  const results: Article[] = [];
  for (const node of nodes) {
    if (node.type === 'page' && node.path) {
      let fullPath = node.path;
      if (!fullPath.endsWith('/')) fullPath += '/';
      const category = node.category || '';
      if (category) {
        fullPath = `/${category}${fullPath}`;
      }
      results.push({
        title: node.title,
        path: fullPath,
        hash: node.hash || '',
        locale: node.locale || 'en',
        category: category,
        tags: Array.isArray(node.tags) ? node.tags : [],
        createdAt: node.createdAt || '',
        lastUpdatedAt: node.lastUpdatedAt || '',
        folderPath: node.folderPath || parentFolder || '',
      });
    }
    if (node.children && node.children.length > 0) {
      const folder = node.title || parentFolder;
      results.push(...collectArticles(node.children, folder));
    }
  }
  return results;
}

function groupByCategory(articles: Article[]): CategoryGroup[] {
  const map = new Map<string, Article[]>();
  for (const a of articles) {
    const key = a.category || 'Uncategorized';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(a);
  }
  return Array.from(map.entries())
    .map(([name, articles]) => ({ name, articles }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function groupByTag(articles: Article[]): TagGroup[] {
  const map = new Map<string, Article[]>();
  for (const a of articles) {
    if (a.tags.length === 0) {
      const key = 'untagged';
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

/**
 * Generate frontpage data files from the merged navigation.
 */
function generateFrontpageData() {
  console.log(`\n[build-categories] Generating frontpage data...`);

  const articles = collectArticles(allNavigations);
  const categories = groupByCategory(articles);
  const tags = groupByTag(articles);

  // Extract category display names from site-data.json categories field
  const categoryNames: Record<string, Record<string, string>> = {};
  // Re-read the merged site-data.json to get categories mapping
  const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');
  if (fs.existsSync(siteDataPath)) {
    try {
      const raw = fs.readFileSync(siteDataPath, 'utf-8');
      const siteData: SiteData = JSON.parse(raw);
      if (siteData.categories) {
        Object.assign(categoryNames, siteData.categories);
      }
    } catch {
      // ignore
    }
  }

  fs.mkdirSync(frontpageDataDir, { recursive: true });
  fs.writeFileSync(path.join(frontpageDataDir, 'articles.json'), JSON.stringify(articles, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'categories.json'), JSON.stringify(categories, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'tags.json'), JSON.stringify(tags, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'category-names.json'), JSON.stringify(categoryNames, null, 2));

  console.log(`  - articles:   ${articles.length} items`);
  console.log(`  - categories: ${categories.length} groups`);
  console.log(`  - tags:       ${tags.length} groups`);
  console.log(`  - categoryNames: ${Object.keys(categoryNames).length} entries`);
}

/**
 * Build the frontpage sub-project.
 */
function buildFrontpage() {
  console.log(`\n========================================`);
  console.log(`[build-categories] Building frontpage...`);
  console.log(`========================================\n`);

  // Ensure frontpage node_modules exist
  if (!fs.existsSync(path.join(frontpageRoot, 'node_modules'))) {
    console.log('[build-categories] Installing frontpage dependencies...');
    execSync('pnpm install --frozen-lockfile', {
      cwd: frontpageRoot,
      stdio: 'inherit',
    });
  }

  execSync('pnpm build', {
    cwd: frontpageRoot,
    stdio: 'inherit',
    env: { ...process.env },
  });

  // Copy dist to gh-page-output/ root (not frontpage/ subdir)
  const outputDir = path.join(projectRoot, 'gh-page-output');
  // Do NOT wipe the whole outputDir — category builds already live here.
  // Just ensure the directory exists and copy frontpage files on top.
  fs.mkdirSync(outputDir, { recursive: true });

  if (!fs.existsSync(frontpageDist)) {
    throw new Error(`[build-categories] frontpage/dist not found after build.`);
  }

  // Copy contents of frontpage/dist into gh-page-output/ root
  const copyRecursive = (src: string, dest: string) => {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        copyRecursive(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  };
  copyRecursive(frontpageDist, outputDir);

  console.log(`\n[build-categories] Frontpage copied to ${outputDir}\n`);
}

/**
 * Build a single category (or flat mode if category is empty string).
 */
function buildCategory(category: string) {
  const label = category || '(flat mode)';
  console.log(`\n========================================`);
  console.log(`[build-categories] Building: ${label}`);
  console.log(`========================================\n`);

  // Step 1: Clean intermediate build output
  console.log(`[build-categories] Cleaning build output...`);
  cleanBuildOutput();

  // Step 2: Run vmd:gen for this category
  const devPath = path.join(projectRoot, 'dev');
  console.log(`[build-categories] Generating VMD pages for ${label}...`);
  execSync(`npx tsx vmd_parser/main.ts "${devPath}" "${category}"`, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: category },
  });

  // Step 2.5: Build search index (lexemeStats) for this category
  console.log(`[build-categories] Building search index for ${label}...`);
  execSync('python3 scripts/search-script/lex.py --compress', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: category },
  });

  // Step 3: Run next build (distDir automatically picks up VMD_CATEGORY)
  console.log(`[build-categories] Running Next.js build for ${label}...`);
  execSync('npx next build', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: category },
  });

  // Step 4: Collect navigation from this category's build
  collectNavigation(category);

  console.log(`\n[build-categories] Finished: ${label}\n`);
}

function main() {
  const devPath = path.join(projectRoot, 'dev');

  // If dev/ doesn't exist, run vmd_parser/main.ts first to trigger syncFromGit
  if (!fs.existsSync(devPath)) {
    console.log('[build-categories] dev/ folder not found. Running vmd:gen to sync from git first...');
    execSync('npx tsx vmd_parser/main.ts', {
      cwd: projectRoot,
      stdio: 'inherit',
    });
  }

  const categories = detectCategories(devPath);

  console.log(`\n========================================`);
  console.log(`[build-categories] Detected categories: ${categories.length > 0 && categories[0] ? categories.join(', ') : '(flat mode)'}`);
  console.log(`========================================\n`);

  for (const category of categories) {
    buildCategory(category);
  }

  // Step 5-6: Generate unified frontpage data
  generateFrontpageData();

  // Step 7-8: Build frontpage and copy to gh-page-output/frontpage/
  buildFrontpage();

  console.log(`\n========================================`);
  console.log(`[build-categories] All builds completed!`);
  console.log(`========================================\n`);
}

main();
