/** Generate one plain-text search document per page and its lightweight index. */
import fs from 'node:fs';
import path from 'node:path';
import { extractSearchText } from '../vmd_parser/remark_document';
import { parseVmd } from '../vmd_parser/remark_compiler';
import { parseFrontmatterDocument } from '../vmd_parser/frontmatter';
import { getStrings } from '../config/site.config';

interface NavItem {
  title: string;
  type?: 'folder' | 'page';
  path?: string;
  hash?: string;
  mdPath?: string;
  category?: string;
  children?: NavItem[];
}

interface SiteData {
  navigation: NavItem[];
  searchIndex?: SearchPointer[];
  [key: string]: any;
}

interface SearchPointer {
  hash: string;
  path: string;
  title: string;
  category?: string;
}

function collectPages(nodes: NavItem[]): NavItem[] {
  const pages: NavItem[] = [];
  for (const node of nodes) {
    if (node.type === 'page' && node.hash && node.mdPath) {
      pages.push(node);
    }
    if (node.children && node.children.length > 0) {
      pages.push(...collectPages(node.children));
    }
  }
  return pages;
}

export function generateSearchStrings(projectRoot: string): void {
  const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');
  const stringsDir = path.join(projectRoot, 'public', 'vmdjson', 'search-strings');

  console.log('[generate-search] Loading site-data.json...');
  const siteData = JSON.parse(fs.readFileSync(siteDataPath, 'utf-8')) as SiteData;
  const pages = collectPages(siteData.navigation || []);
  console.log(`[generate-search] Found ${pages.length} pages to index.`);

  fs.mkdirSync(stringsDir, { recursive: true });
  const searchIndex: SearchPointer[] = [];
  let generated = 0;
  let skipped = 0;

  for (const page of pages) {
    const hash = page.hash!;
    const mdPath = page.mdPath!;
    const absoluteMdPath = path.resolve(projectRoot, mdPath);

    if (!fs.existsSync(absoluteMdPath)) {
      console.warn(`[generate-search] Markdown not found, skipping: ${mdPath}`);
      skipped++;
      continue;
    }

    const raw = fs.readFileSync(absoluteMdPath, 'utf-8');
    const body = parseFrontmatterDocument(raw).body;
    let normalized: string;
    try {
      normalized = extractSearchText(parseVmd(body));
    } catch (error) {
      // Match the rendered error page without preventing search or the frontpage build.
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[generate-search] Using compile error text for ${mdPath}: ${message}`);
      normalized = `${getStrings().code.compileError}\n${message}`;
    }

    fs.writeFileSync(path.join(stringsDir, `${hash}.txt`), normalized, 'utf-8');
    searchIndex.push({
      hash,
      path: page.path || `/page/${hash}`,
      title: page.title,
      category: page.category,
    });
    generated++;
  }

  delete siteData.lexemeStats;
  siteData.searchIndex = searchIndex;
  fs.writeFileSync(siteDataPath, JSON.stringify(siteData, null, 2), 'utf-8');

  console.log(`[generate-search] Generated ${generated} string files, skipped ${skipped}.`);
  console.log(`[generate-search] Wrote searchIndex with ${searchIndex.length} pointers.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  generateSearchStrings(path.resolve(__dirname, '..'));
}
