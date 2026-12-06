#!/usr/bin/env tsx
/**
 * ============================================================================
 * 2-build-categories.ts - Per-Category Build Orchestrator + Frontpage Builder
 * ============================================================================
 *
 * DIRECTORY DETECTION
 * ----------------------------------------------------------------------------
 *
 *   CATEGORY MODE: categories are declared in dev/v0plex.yaml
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
 *     8. Copy frontpage/dist/ contents to gh-page-output/ root
 *
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { hashCategory } from '../vmd_parser/category-slug';
import { readContentConfig } from '../vmd_parser/content-config';
import { syncContentRepository } from '../vmd_parser/content-sync';
import { generateDownloads } from './6-generate-downloads';
import { cleanGeneratedArtifacts } from './clean-generated';

// Use project root (one level up from scripts/)
const projectRoot = path.resolve(__dirname, '..');
const frontpageRoot = path.join(projectRoot, 'frontpage');
const frontpageDataDir = path.join(frontpageRoot, 'src', 'data');
const frontpageDist = path.join(frontpageRoot, 'dist');

// In-memory accumulator for per-category navigation
const allNavigations: any[] = [];

/**
 * Read category ids in YAML order.
 */
function detectCategories(devPath: string): string[] {
  if (!fs.existsSync(devPath)) {
    console.error(`[build-categories] dev/ folder not found: ${devPath}`);
    process.exit(1);
  }
  return Object.keys(readContentConfig(devPath).categories);
}

/**
 * Clean intermediate build artifacts (app/page/*, public/vmd*, .next/)
 * .next/ must be wiped between category builds so Next.js doesn't reuse
 * cached page manifests from the previous category.
 */
function cleanBuildOutput() {
  const cleanPaths = [
    path.join(projectRoot, 'app', 'page'),
    path.join(projectRoot, 'public', 'vmdjson'),
    path.join(projectRoot, 'public', 'vmdimage'),
    path.join(projectRoot, 'public', 'vmdcode'),
    path.join(projectRoot, '.next'),
  ];
  for (const p of cleanPaths) {
    fs.rmSync(p, { recursive: true, force: true });
  }
}

/**
 * Wipe the gh-page-output directory so stale category folders
 * (e.g. old Chinese/English-named builds) don't accumulate across rebuilds.
 */
function cleanGhPageOutput() {
  const outputDir = path.join(projectRoot, 'gh-page-output');
  if (!fs.existsSync(outputDir)) return;

  for (const entry of fs.readdirSync(outputDir, { withFileTypes: true })) {
    const entryPath = path.join(outputDir, entry.name);
    fs.rmSync(entryPath, { recursive: true, force: true });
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

/**
 * Copy generated downloads (pdf/docx/md + images/) for a category from
 * dev/<category>/downloads/ into the static export gh-page-output/<slug>/downloads/.
 *
 * Called after `next build` because next build wipes the distDir
 * (gh-page-output/<slug>). If no downloads were generated (e.g. pandoc
 * failure), the source dir won't exist and this is a no-op.
 *
 * Flat mode: category='' -> dev/downloads/ -> gh-page-output/downloads/.
 */
function copyDownloadsToOutput(category: string, categorySlug: string) {
  const srcDir = path.join(projectRoot, 'dev', category, 'downloads');
  if (!fs.existsSync(srcDir)) {
    return;
  }
  const destDir = path.join(projectRoot, 'gh-page-output', categorySlug, 'downloads');
  fs.mkdirSync(destDir, { recursive: true });
  fs.cpSync(srcDir, destDir, { recursive: true });
  console.log(`[build-categories] Copied downloads -> gh-page-output/${categorySlug || ''}/downloads/`);
}

// ---------------------------------------------------------------------------
// Frontpage data generation helpers
// ---------------------------------------------------------------------------

interface Article {
  title: string;
  path: string;
  hash: string;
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

interface NavItem {
  title: string;
  type?: 'folder' | 'page';
  path?: string;
  hash?: string;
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

  // Read every category from the content configuration, not only the last build.
  const categoryNames: Record<string, string> = {};
  const contentConfig = readContentConfig(path.join(projectRoot, 'dev'));
  for (const [id, category] of Object.entries(contentConfig.categories)) {
    categoryNames[hashCategory(id)] = category.name;
  }

  fs.mkdirSync(frontpageDataDir, { recursive: true });
  fs.writeFileSync(path.join(frontpageDataDir, 'articles.json'), JSON.stringify(articles, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'categories.json'), JSON.stringify(categories, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'tags.json'), JSON.stringify(tags, null, 2));
  fs.writeFileSync(path.join(frontpageDataDir, 'category-names.json'), JSON.stringify(categoryNames, null, 2));

  // Write frontpage category display names
  const siteConfig = {
    categories: categoryNames,
  };
  fs.writeFileSync(path.join(frontpageDataDir, 'site-config.json'), JSON.stringify(siteConfig, null, 2));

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
    execSync('npm install', {
      cwd: frontpageRoot,
      stdio: 'inherit',
    });
  }

  execSync('npm run build', {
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
 * Copy eximbank logo SVGs from public/ to gh-page-output/ root.
 * This ensures both eximbank.svg and eximbank-rect.svg are available
 * at the site root for favicon and header logo references.
 */
function copyEximbankLogos() {
  console.log(`\n[build-categories] Copying eximbank logos to gh-page-output/...`);

  const outputDir = path.join(projectRoot, 'gh-page-output');
  fs.mkdirSync(outputDir, { recursive: true });

  const logos = ['eximbank.svg', 'eximbank-rect.svg'];
  for (const logo of logos) {
    const src = path.join(projectRoot, 'public', logo);
    const dest = path.join(outputDir, logo);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`  ✓ Copied ${logo} -> gh-page-output/${logo}`);
    } else {
      console.warn(`  ⚠ ${logo} not found in public/, skipping`);
    }
  }
}

/**
 * Build a single category (or flat mode if category is empty string).
 */
function buildCategory(category: string) {
  const categorySlug = category ? hashCategory(category) : '';
  const label = category || '(flat mode)';
  const slugLabel = categorySlug || '(flat mode)';
  console.log(`\n========================================`);
  console.log(`[build-categories] Building: ${label} (${slugLabel})`);
  console.log(`========================================\n`);

  // Step 1: Clean intermediate build output
  console.log(`[build-categories] Cleaning build output...`);
  cleanBuildOutput();

  // Step 2: Run vmd:gen for this category
  const devPath = path.join(projectRoot, 'dev');
  console.log(`[build-categories] Generating VMD pages for ${label}...`);
  execSync(`npx tsx vmd_parser/main.ts "${devPath}" "${categorySlug}" "${category}"`, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: categorySlug },
  });

  // Step 2.5: Generate brute-force search strings for this category
  console.log(`[build-categories] Generating search strings for ${label}...`);
  execSync('npx tsx scripts/3-generate-search-strings.ts', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: categorySlug },
  });

  // Step 2.6: Generate PDF/Word/Markdown downloads for this category.
  // Runs BEFORE next build so the injected `downloads` field is exported into
  // gh-page-output/<slug>/vmdjson/site-data.json. Failures are non-fatal.
  console.log(`[build-categories] Generating downloads for ${label}...`);
  generateDownloads(projectRoot, category, categorySlug);

  // Step 3: Run next build (distDir automatically picks up VMD_CATEGORY)
  console.log(`[build-categories] Running Next.js build for ${label}...`);
  execSync('npx next build', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, VMD_CATEGORY: categorySlug },
  });

  // Step 3.5: Copy this category's generated downloads into the static export.
  // Must run AFTER next build (next build clears the distDir gh-page-output/<slug>).
  copyDownloadsToOutput(category, categorySlug);

  // Step 4: Collect navigation from this category's build
  collectNavigation(category);


  console.log(`\n[build-categories] Finished: ${label}\n`);
}

function main() {
  let succeeded = false;

  try {
    // dev/ is a disposable synchronized copy. Refresh it before reading YAML so
    // category detection can never use configuration left by an earlier build.
    syncContentRepository(projectRoot);
    const devPath = path.join(projectRoot, 'dev');
    const categories = detectCategories(devPath);
    const categorySlugs = categories.map(c => c ? hashCategory(c) : '(flat mode)');
    console.log(`\n========================================`);
    console.log(`[build-categories] Detected categories: ${categories.length > 0 && categories[0] ? categories.join(', ') : '(flat mode)'}`);
    console.log(`[build-categories] Category slugs:     ${categorySlugs.join(', ')}`);
    console.log(`========================================\n`);

    cleanGhPageOutput();
    for (const category of categories) buildCategory(category);

    generateFrontpageData();
    buildFrontpage();
    copyEximbankLogos();
    succeeded = true;

    console.log(`\n========================================`);
    console.log(`[build-categories] All builds completed!`);
    console.log(`========================================\n`);
  } finally {
    // A successful build keeps only the deployable static site. Failed builds
    // also remove partial static output; no compiler/IR cache is left behind.
    cleanGeneratedArtifacts(projectRoot, { includeOutput: !succeeded });
    console.log('[build-categories] Generated intermediates cleaned.');
  }
}

main();
