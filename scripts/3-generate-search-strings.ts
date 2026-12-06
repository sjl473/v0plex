#!/usr/bin/env tsx
/**
 * ============================================================================
 * 3-generate-search-strings.ts - Per-Category Brute-Force Search String Generator
 * ============================================================================
 *
 * Reads the per-category site-data.json produced by vmd_parser/main.ts,
 * extracts every page's text through the shared Remark AST, strips
 * frontmatter, and writes one string file per page:
 *
 *   public/vmdjson/search-strings/<page-hash>.txt
 *
 * It also adds a lightweight `searchIndex` array to site-data.json containing
 * only pointers (hash / path / title) so the runtime sidebar can load the
 * strings and perform in-category brute-force substring matching.
 *
 * The old `lexemeStats` block is removed from site-data.json because it is
 * no longer needed.
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { extractSearchText } from '../vmd_parser/remark_document';
import { parseVmd } from '../vmd_parser/remark_compiler';
import { parseFrontmatterDocument } from '../vmd_parser/frontmatter';

const projectRoot = path.resolve(__dirname, '..');
const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');
const stringsDir = path.join(projectRoot, 'public', 'vmdjson', 'search-strings');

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
    [key: string]: any;
}

interface SearchPointer {
    hash: string;
    path: string;
    title: string;
    category?: string;
}

function loadSiteData(): SiteData {
    const raw = fs.readFileSync(siteDataPath, 'utf-8');
    return JSON.parse(raw) as SiteData;
}

function saveSiteData(data: SiteData): void {
    fs.writeFileSync(siteDataPath, JSON.stringify(data, null, 2), 'utf-8');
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

function generateSearchStrings(): void {
    console.log('[generate-search-strings] Loading site-data.json...');
    const siteData = loadSiteData();

    const pages = collectPages(siteData.navigation || []);
    console.log(`[generate-search-strings] Found ${pages.length} pages to index.`);

    fs.mkdirSync(stringsDir, { recursive: true });

    const searchIndex: SearchPointer[] = [];
    let generated = 0;
    let skipped = 0;

    for (const page of pages) {
        const hash = page.hash!;
        const mdPath = page.mdPath!;
        const absoluteMdPath = path.resolve(projectRoot, mdPath);

        if (!fs.existsSync(absoluteMdPath)) {
            console.warn(`[generate-search-strings] Markdown not found, skipping: ${mdPath}`);
            skipped++;
            continue;
        }

        const raw = fs.readFileSync(absoluteMdPath, 'utf-8');
        const body = parseFrontmatterDocument(raw).body;
        const normalized = extractSearchText(parseVmd(body));

        const stringFilePath = path.join(stringsDir, `${hash}.txt`);
        fs.writeFileSync(stringFilePath, normalized, 'utf-8');

        searchIndex.push({
            hash,
            path: page.path || `/page/${hash}`,
            title: page.title,
            category: page.category,
        });

        generated++;
    }

    // Replace lexemeStats with the new searchIndex; keep everything else.
    delete siteData.lexemeStats;
    siteData.searchIndex = searchIndex;

    saveSiteData(siteData);

    console.log(`[generate-search-strings] Generated ${generated} string files, skipped ${skipped}.`);
    console.log(`[generate-search-strings] Wrote searchIndex with ${searchIndex.length} pointers.`);
}

generateSearchStrings();
