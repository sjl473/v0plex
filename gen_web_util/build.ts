#!/usr/bin/env tsx
/** Build every category site, then place the frontpage at the output root. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { hashCategory } from './category-slug';
import { readContentConfig } from './content-config';
import { syncContentRepository } from './content-sync';
import { cleanGeneratedArtifacts, cleanGeneratedSection } from './clean-generated';
import { generateSearchStrings } from './generate-search';
import { stageVmdSite, writeVmdArchive, type VmdArchiveCategory } from './vmd-archive';

const projectRoot = path.resolve(__dirname, '..');
const outputDir = path.join(projectRoot, 'gh-page-output');
const frontpageDataDir = path.join(projectRoot, 'frontpage', 'src', 'data');
const frontpageDist = path.join(projectRoot, 'frontpage', 'dist');
const archiveRequested = process.argv.includes('--archive');
const archiveStagingRoot = path.join(projectRoot, '.cache', 'vmd-archive');
const archiveOutputPath = path.join(projectRoot, 'vmd-archive.zip');
const buildEnvironment = {
  ...process.env,
  NEXT_PUBLIC_BUILD_DATE: process.env.NEXT_PUBLIC_BUILD_DATE || new Date().toISOString(),
};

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

const tsxCli = path.join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const nextCli = path.join(projectRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

function runNode(cli: string, args: string[], categorySlug = ''): void {
  execFileSync(process.execPath, [cli, ...args], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...buildEnvironment, VMD_CATEGORY: categorySlug },
  });
}

function collectArticles(nodes: NavItem[], parentFolder = ''): Article[] {
  const articles: Article[] = [];
  for (const node of nodes) {
    if (node.type === 'page' && node.path) {
      const route = node.path.endsWith('/') ? node.path : `${node.path}/`;
      const category = node.category || '';
      articles.push({
        title: node.title,
        path: category ? `/${category}${route}` : route,
        hash: node.hash || '',
        category,
        tags: Array.isArray(node.tags) ? node.tags : [],
        createdAt: node.createdAt || '',
        lastUpdatedAt: node.lastUpdatedAt || '',
        folderPath: node.folderPath || parentFolder || '',
      });
    }
    if (node.children?.length) {
      articles.push(...collectArticles(node.children, node.title || parentFolder));
    }
  }
  return articles;
}

function generateFrontpageData(navigation: NavItem[], categoryNames: Record<string, string>): void {
  const articles = collectArticles(navigation);
  fs.mkdirSync(frontpageDataDir, { recursive: true });
  fs.writeFileSync(
    path.join(frontpageDataDir, 'articles.json'),
    JSON.stringify(articles, null, 2),
  );
  fs.writeFileSync(
    path.join(frontpageDataDir, 'category-names.json'),
    JSON.stringify(categoryNames, null, 2),
  );
  console.log(`[build] Frontpage data: ${articles.length} articles, ${Object.keys(categoryNames).length} categories.`);
}

function buildCategory(category: string): NavItem[] {
  const categorySlug = category ? hashCategory(category) : '';
  const label = category || '(flat mode)';
  console.log(`\n[build] Generating ${label} (${categorySlug || 'root'})...`);

  cleanGeneratedSection(projectRoot, 'CATEGORY');
  runNode(tsxCli, [
    'gen_web_util/main.ts',
    path.join(projectRoot, 'dev'),
    categorySlug,
    category,
  ], categorySlug);
  generateSearchStrings(projectRoot);
  runNode(nextCli, ['build'], categorySlug);

  const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');
  const siteData = JSON.parse(fs.readFileSync(siteDataPath, 'utf-8')) as { navigation?: NavItem[] };
  if (!Array.isArray(siteData.navigation)) {
    throw new Error(`[build] Missing navigation for ${label}.`);
  }
  console.log(`[build] Exported ${label}: ${siteData.navigation.length} navigation items.`);
  return siteData.navigation;
}

function stageCategoryArchive(category: string, archives: VmdArchiveCategory[]): void {
  if (!archiveRequested) return;
  const categorySlug = category ? hashCategory(category) : '';
  archives.push(stageVmdSite(projectRoot, archiveStagingRoot, category, categorySlug));
}

function buildFrontpage(): void {
  console.log('\n[build] Building frontpage...');
  runNode(nextCli, ['build', 'frontpage']);
  if (!fs.existsSync(frontpageDist)) {
    throw new Error('[build] frontpage/dist was not created.');
  }
  fs.mkdirSync(outputDir, { recursive: true });
  fs.cpSync(frontpageDist, outputDir, { recursive: true });
  fs.copyFileSync(path.join(projectRoot, 'public', 'favicon.svg'), path.join(outputDir, 'favicon.svg'));
}

function main(): void {
  let succeeded = false;
  try {
    cleanGeneratedArtifacts(projectRoot, { includeOutput: true });
    syncContentRepository(projectRoot);
    const contentConfig = readContentConfig(path.join(projectRoot, 'dev'));
    const categories = Object.keys(contentConfig.categories);
    const categoryNames = Object.fromEntries(
      Object.entries(contentConfig.categories).map(([id, category]) => [hashCategory(id), category.name]),
    );

    console.log(`[build] Categories: ${categories.join(', ') || '(flat mode)'}`);
    const navigation: NavItem[] = [];
    const archives: VmdArchiveCategory[] = [];
    for (const category of categories) {
      navigation.push(...buildCategory(category));
      stageCategoryArchive(category, archives);
    }

    generateFrontpageData(navigation, categoryNames);
    buildFrontpage();

    if (archiveRequested) {
      writeVmdArchive(archiveStagingRoot, archiveOutputPath, archives);
      console.log(`[build] Wrote vmd-archive.zip (${archives.length} sites).`);
    }

    succeeded = true;
    console.log('\n[build] Complete: gh-page-output/');
  } finally {
    cleanGeneratedArtifacts(projectRoot, { includeOutput: !succeeded });
  }
}

main();
