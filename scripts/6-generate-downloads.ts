/**
 * ============================================================================
 * 6-generate-downloads.ts - Per-category PDF/Word/Markdown download generation
 * ============================================================================
 *
 * Exports `generateDownloads(projectRoot, category, categorySlug)` which:
 *
 *   1. Reads this category's public/vmdjson/site-data.json (navigation tree).
 *   2. Collects pages depth-first (type=page, has mdPath).
 *   3. For each page: read original markdown, strip frontmatter, run
 *      stripVmdCustomTags() on a copy, rewrite image links to staged copies.
 *   4. Concatenates pages with an H1 (page title) + "\newpage" separators into
 *      a combined.md alongside a staging/images/ folder.
 *   5. Calls the venv python (scripts/7-convert-md-pandoc.py) to produce
 *      <fileBase>.pdf (typst) and <fileBase>.docx.
 *   6. Writes <fileBase>.{pdf,docx,md} + images/ to dev/<category>/downloads/.
 *   7. Injects a `downloads` field into site-data.json so the sidebar shows
 *      the download button.
 *
 * Path conventions (see plan):
 *   - Category mode: fileBase = safeFileName(category) (human-readable,
 *     Unicode-preserving); dev/<category>/downloads/
 *   - Flat mode:     fileBase = 'site'; category = '' -> dev/downloads/
 *
 * `downloads` stores basePath-relative paths (e.g. "downloads/<fileBase>.pdf");
 * the sidebar prepends `${BASE_PATH}/` to form the fetch URL, matching how it
 * fetches vmdjson/site-data.json.
 *
 * Failures are non-fatal: any error is caught, warned, and the downloads field
 * is left unset so the sidebar simply hides the button for that category.
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { parseVmd } from '../vmd_parser/remark_compiler';
import { parseFrontmatterDocument } from '../vmd_parser/frontmatter';
import {
  rewriteImageUrlsInPlace,
  serializeVmdMarkdown,
  stripVmdWrappersInPlace
} from '../vmd_parser/remark_document';
import { ensurePandocEnv } from './4-setup-pandoc-env';

/**
 * PDF theme for PDF/DOCX. Defaults to the "github" CSS theme in
 * markdown2pdf-theme/ so the IBM Plex fonts + Carbon styling are always
 * applied. Override via V0PLEX_DOWNLOAD_THEME env var:
 *   - a PDF theme .css file path
 *   - a theme name (e.g. "github") resolved from markdown2pdf-theme/
 * The themed pipeline (Chromium PDF + CSS-derived reference DOCX) is used;
 * if it fails, we fall back to the default typst pipeline.
 */
function resolveTheme(projectRoot: string): string | null {
  const theme = process.env.V0PLEX_DOWNLOAD_THEME || 'github';
  if (fs.existsSync(theme) && fs.statSync(theme).isFile()) return path.resolve(theme);
  const themesDir = path.join(projectRoot, 'markdown2pdf-theme');
  const byName = [
    path.join(themesDir, theme, `${theme}.css`),
    path.join(themesDir, `${theme}.css`),
  ];
  for (const c of byName) if (fs.existsSync(c)) return path.resolve(c);
  console.warn(`[generate-downloads] Theme "${theme}" not found, using default pipeline.`);
  return null;
}

interface NavNode {
  title: string;
  type?: 'folder' | 'page';
  path?: string;
  hash?: string;
  mdPath?: string;
  category?: string;
  children?: NavNode[];
}

interface DownloadsField {
  pdf: string;
  docx: string;
  md: string;
  all: string;
}

interface SiteDataJson {
  navigation: NavNode[];
  [key: string]: any;
}

function collectPagesDepthFirst(nodes: NavNode[]): NavNode[] {
  const pages: NavNode[] = [];
  const walk = (list: NavNode[]) => {
    for (const node of list) {
      if (node.children && node.children.length > 0) {
        walk(node.children);
      }
      if (node.type === 'page' && node.mdPath) {
        pages.push(node);
      }
    }
  };
  walk(nodes);
  return pages;
}

/**
 * Resolve an image src to an absolute file path, mirroring the candidate
 * order used by VmdUtil.processImageAndGetHash(). Returns null if not found.
 */
function resolveImage(
  projectRoot: string,
  category: string,
  src: string,
  currentFile: string
): string | null {
  if (/^(https?:)?\/\//.test(src)) return null; // skip remote

  const decoded = decodeURIComponent(src);
  const basename = path.basename(decoded);
  const candidates: string[] = [
    path.join(projectRoot, 'dev', 'assets', 'images', decoded),
    path.join(projectRoot, 'dev', 'assets', 'images', basename),
  ];
  if (category) {
    candidates.push(path.join(projectRoot, 'dev', category, 'assets', 'images', decoded));
    candidates.push(path.join(projectRoot, 'dev', category, 'assets', 'images', basename));
  }
  candidates.push(path.join(projectRoot, 'public', decoded));
  candidates.push(path.normalize(path.join(path.dirname(currentFile), decoded)));
  candidates.push(path.join(projectRoot, decoded));

  return candidates.find((p) => fs.existsSync(p)) || null;
}

function safeName(name: string): string {
  return name.replace(/[^\w.\-]+/g, '_');
}

/**
 * Build a filesystem/URL-safe base name from a category name.
 *
 * Unlike `safeName` (used for staged image files), this PRESERVES Unicode
 * letters (incl. CJK) so a non-ASCII category stays readable in
 * the generated file name instead of collapsing to
 * underscores. Path-unsafe characters and whitespace are normalized.
 */
function safeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-') // path-unsafe -> dash
    .replace(/\s+/g, '_')           // whitespace -> underscore
    // Drop anything that isn't a Unicode letter/number, dot, dash or underscore.
    .replace(/[^\p{L}\p{N}._-]+/gu, '')
    .replace(/[-_]{2,}/g, '_')      // collapse runs of separators
    .replace(/^[-_.]+|[-_.]+$/g, ''); // trim leading/trailing separators
  return cleaned || 'site';
}

export function generateDownloads(
  projectRoot: string,
  category: string,
  categorySlug: string
): void {
  const label = category || '(flat mode)';
  // Name the output files after the human-readable category name (Unicode-safe)
  // instead of the opaque 6-hex slug, so users see a readable filename.
  // categorySlug is still used for routing (gh-page-output/<slug>/downloads/).
  const fileBase = category ? safeFileName(category) : 'site';
  const siteDataPath = path.join(projectRoot, 'public', 'vmdjson', 'site-data.json');

  try {
    if (!fs.existsSync(siteDataPath)) {
      console.warn(`[generate-downloads] No site-data.json for ${label}, skipping.`);
      return;
    }

    const siteData: SiteDataJson = JSON.parse(fs.readFileSync(siteDataPath, 'utf-8'));
    const pages = collectPagesDepthFirst(siteData.navigation || []);
    if (pages.length === 0) {
      console.warn(`[generate-downloads] No pages with mdPath for ${label}, skipping.`);
      return;
    }

    console.log(`[generate-downloads] Building downloads for ${label}: ${pages.length} pages.`);

    // --- Staging ---
    const stagingDir = path.join(projectRoot, '.cache', 'downloads-staging', fileBase);
    const stagingImagesDir = path.join(stagingDir, 'images');
    fs.rmSync(stagingDir, { recursive: true, force: true });
    fs.mkdirSync(stagingImagesDir, { recursive: true });

    const imageCache = new Map<string, string>(); // absSrc -> staged filename
    let imgCounter = 0;

    const parts: string[] = [];

    for (const page of pages) {
      const absMd = path.resolve(projectRoot, page.mdPath!);
      if (!fs.existsSync(absMd)) {
        console.warn(`[generate-downloads] Markdown missing, skipping page: ${page.mdPath}`);
        continue;
      }

      const raw = fs.readFileSync(absMd, 'utf-8');
      const body = parseFrontmatterDocument(raw).body;
      const document = stripVmdWrappersInPlace(parseVmd(body));

      // Rewrite only actual image nodes. Markdown-looking text inside code is
      // opaque in the AST and therefore never copied or rewritten.
      rewriteImageUrlsInPlace(document, (src) => {
        const resolved = resolveImage(projectRoot, category, src, absMd);
        if (!resolved) return src; // leave as-is (e.g. remote or missing)

        let staged = imageCache.get(resolved);
        if (!staged) {
          imgCounter++;
          const ext = path.extname(resolved) || path.extname(src) || '';
          staged = safeName(`${imgCounter}-${path.basename(resolved, ext)}${ext}`);
          fs.copyFileSync(resolved, path.join(stagingImagesDir, staged));
          imageCache.set(resolved, staged);
        }
        return `images/${staged}`;
      });

      const stripped = serializeVmdMarkdown(document);
      const trimmed = stripped.trim();
      // Only inject an H1 when the body doesn't already open with one.
      // Most source pages carry their own descriptive H1;
      // injecting another from the frontmatter title (a generic category name)
      // would render two H1s in the PDF, so we keep the page's own.
      const firstNode = document.children[0];
      const hasOwnH1 = firstNode?.type === 'heading' && firstNode.depth === 1;
      const pageBlock = hasOwnH1
        ? `${trimmed}\n\n\\newpage\n`
        : `# ${(page.title || '').trim() || path.basename(page.mdPath!)}\n\n${trimmed}\n\n\\newpage\n`;
      parts.push(pageBlock);
    }

    if (parts.length === 0) {
      console.warn(`[generate-downloads] No readable pages for ${label}, skipping.`);
      return;
    }

    const combinedMd = parts.join('\n');
    const combinedPath = path.join(stagingDir, 'combined.md');
    fs.writeFileSync(combinedPath, combinedMd, 'utf-8');

    // --- Toolchain + convert ---
    const { python, typst } = ensurePandocEnv(projectRoot);
    const defaultConverter = path.join(projectRoot, 'scripts', '7-convert-md-pandoc.py');
    const themedConverter = path.join(projectRoot, 'scripts', '8-convert-md-pdf-theme.py');
    const outPdf = path.join(stagingDir, `${fileBase}.pdf`);
    const outDocx = path.join(stagingDir, `${fileBase}.docx`);
    const themeCss = resolveTheme(projectRoot);

    console.log(`[generate-downloads] Converting (pdf+docx) for ${label}...`);
    let converted = false;
    if (themeCss) {
      try {
        execSync(
          `"${python}" "${themedConverter}" "${combinedPath}" "${outPdf}" "${outDocx}" "${themeCss}"`,
          { stdio: 'inherit' }
        );
        converted = fs.existsSync(outPdf) && fs.existsSync(outDocx);
      } catch (e) {
        console.warn(`[generate-downloads] Themed conversion failed, falling back to default pipeline: ${e instanceof Error ? e.message : e}`);
      }
    }
    if (!converted) {
      execSync(
        `"${python}" "${defaultConverter}" "${combinedPath}" "${outPdf}" "${outDocx}" "${typst}"`,
        { stdio: 'inherit' }
      );
    }

    if (!fs.existsSync(outPdf) || !fs.existsSync(outDocx)) {
      throw new Error('conversion did not produce expected output files.');
    }

    // --- Write to dev/<category>/downloads/ ---
    const devDownloadsDir = path.join(projectRoot, 'dev', category, 'downloads');
    fs.rmSync(devDownloadsDir, { recursive: true, force: true });
    fs.mkdirSync(devDownloadsDir, { recursive: true });

    fs.copyFileSync(outPdf, path.join(devDownloadsDir, `${fileBase}.pdf`));
    fs.copyFileSync(outDocx, path.join(devDownloadsDir, `${fileBase}.docx`));
    fs.copyFileSync(combinedPath, path.join(devDownloadsDir, `${fileBase}.md`));
    if (fs.existsSync(stagingImagesDir)) {
      fs.cpSync(stagingImagesDir, path.join(devDownloadsDir, 'images'), { recursive: true });
    }

    // --- Create ZIP (md + images/) for the Markdown download ---
    const zipName = `${fileBase}.zip`;
    const zipPath = path.join(devDownloadsDir, zipName);
    try {
      // zip the .md and images/ folder from within the downloads dir so
      // paths in the archive are flat (fileBase.md + images/...).
      execSync(`zip -j -r "${zipPath}" "${fileBase}.md"`, {
        cwd: devDownloadsDir,
        stdio: 'pipe',
      });
      if (fs.existsSync(path.join(devDownloadsDir, 'images'))) {
        execSync(`zip -r "${zipPath}" images/`, {
          cwd: devDownloadsDir,
          stdio: 'pipe',
        });
      }
    } catch (e) {
      console.warn(`[generate-downloads] ZIP creation failed (md download will use raw .md): ${e instanceof Error ? e.message : e}`);
    }

    // --- Create all-in-one ZIP (pdf + docx + md + images/) ---
    const allZipName = `${fileBase}-all.zip`;
    const allZipPath = path.join(devDownloadsDir, allZipName);
    try {
      const allFiles = [`${fileBase}.pdf`, `${fileBase}.docx`, `${fileBase}.md`];
      execSync(`zip -j "${allZipPath}" ${allFiles.map(f => `"${f}"`).join(' ')}`, {
        cwd: devDownloadsDir,
        stdio: 'pipe',
      });
      if (fs.existsSync(path.join(devDownloadsDir, 'images'))) {
        execSync(`zip -r "${allZipPath}" images/`, {
          cwd: devDownloadsDir,
          stdio: 'pipe',
        });
      }
    } catch (e) {
      console.warn(`[generate-downloads] all-in-one ZIP creation failed: ${e instanceof Error ? e.message : e}`);
    }

    // --- Inject downloads field into site-data.json ---
    // md points to the zip (md + images bundled) when available, else raw .md.
    // all points to the combined zip (pdf + docx + md + images) when available.
    const mdDownload = fs.existsSync(zipPath)
      ? `downloads/${zipName}`
      : `downloads/${fileBase}.md`;
    const allDownload = fs.existsSync(allZipPath)
      ? `downloads/${allZipName}`
      : mdDownload;
    const downloads: DownloadsField = {
      pdf: `downloads/${fileBase}.pdf`,
      docx: `downloads/${fileBase}.docx`,
      md: mdDownload,
      all: allDownload,
    };
    siteData.downloads = downloads;
    fs.writeFileSync(siteDataPath, JSON.stringify(siteData, null, 2), 'utf-8');

    console.log(`[generate-downloads] Done for ${label}: pdf/docx/zip written to dev/${category || ''}/downloads/`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[generate-downloads] Failed for ${label}, skipping downloads: ${msg}`);
  }
}

if (require.main === module) {
  const projectRoot = path.resolve(__dirname, '..');
  const category = process.argv[2] || '';
  const categorySlug = process.argv[3] || '';
  generateDownloads(projectRoot, category, categorySlug);
}
