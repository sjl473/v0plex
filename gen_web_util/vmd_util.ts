import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AssetManager } from './assets';
import { getCategorySlug } from './category-slug';
import { readContentConfig, type ContentConfig } from './content-config';
import { syncContentRepository } from './content-sync';
import { createVmdError, VmdError, VmdErrorCode, type ErrorLocation } from '../vmd_parser/errors';
import { parseFrontmatterDocument } from '../vmd_parser/frontmatter';
import { resolveAuthors, resolveDate, validateFrontmatter } from './metadata';
import { generatePage } from './page_generator';
import { writeSiteData } from './site-data';
import { SITE_TITLE_BASE } from '../config/min-site.config';
import { BUILD_CONFIG } from './build-config';
import type { AuthorInfo, ImageReference, NavigationNode } from '../vmd_parser/types';

export { createVmdError, isVmdError, VmdError, VmdErrorCode, wrapError, type ErrorLocation } from '../vmd_parser/errors';
export type {
  AuthorInfo,
  CategoriesData,
  FrontMatterAttributes,
  NavigationNode,
  ParseResult,
  SiteData,
  TaggedTitles
} from '../vmd_parser/types';

/** Thin build orchestrator. Article selection and order come only from YAML. */
export class VmdUtil extends AssetManager {
  private errors: VmdError[] = [];
  private navigation: NavigationNode[] = [];
  private categories: Record<string, string> = {};
  private readonly articleLinks = new Map<string, string>();

  constructor(
    projectRoot: string,
    private category = '',
    _categoryOriginalName = ''
  ) {
    super(projectRoot);
  }

  public run(inputPath = 'dev'): boolean {
    try {
      syncContentRepository(this.projectRoot);
      const contentRoot = path.resolve(inputPath);
      const config = readContentConfig(contentRoot);
      this.prepareOutput(config, contentRoot);

      let entries = Object.entries(config.categories);
      if (this.category) {
        entries = entries.filter(([id]) => getCategorySlug(id) === this.category);
        if (!entries.length) throw new Error(`Unknown category: ${this.category}`);
      }

      for (const [id, category] of entries) {
        this.category = getCategorySlug(id);
        this.categories[this.category] = category.name;
        const categoryRoot = path.resolve(contentRoot, category.path);
        for (const article of category.articles) {
          this.processArticle(contentRoot, categoryRoot, article);
        }
      }
      this.category = '';
      this.generateIndex();
      writeSiteData(this.projectRoot, {
        navigation: this.navigation,
        images: this.siteImages,
        categories: this.categories
      });
    } catch (error) {
      this.record(error, VmdErrorCode.BUILD_ERROR);
    }

    if (this.errors.length) this.getErrorStatus({ print: true });
    return this.errors.length === 0;
  }

  public getErrorStatus(options: { print?: boolean; clear?: boolean } = {}) {
    const result = {
      hasErrors: this.errors.length > 0,
      count: this.errors.length,
      errors: [...this.errors]
    };
    if (options.print) this.errors.forEach(error => console.error(error.format()));
    if (options.clear) this.errors = [];
    return result;
  }

  /** Resolve a relative Markdown article link through the YAML route map. */
  public resolveArticleLink(href: string, currentFile?: string): string | null {
    if (!href || href.startsWith('#') || href.startsWith('/') || href.startsWith('//') ||
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) return href;
    const match = href.match(/^([^?#]*)([?#].*)?$/);
    const rawPath = match?.[1] || href;
    if (!/\.(md|mdx)$/i.test(rawPath) || !currentFile) return href;
    try {
      const current = path.isAbsolute(currentFile)
        ? currentFile
        : path.resolve(this.projectRoot, currentFile);
      const target = path.resolve(path.dirname(current), decodeURIComponent(rawPath));
      const route = this.articleLinks.get(target);
      return route ? route + (match?.[2] || '') : null;
    } catch {
      return null;
    }
  }

  public getImageWebPath(hashName: string): string {
    return `${BUILD_CONFIG.IMAGE_WEB_PREFIX}${hashName}`;
  }

  private prepareOutput(config: ContentConfig, contentRoot: string): void {
    this.navigation = [];
    this.errors = [];
    this.categories = {};
    this.articleLinks.clear();
    for (const directory of [
      path.join(this.projectRoot, 'app', BUILD_CONFIG.OUT_DIR),
      path.join(this.projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_CODE_DIR),
      path.join(this.projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_IMAGE_DIR),
      path.join(this.projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_JSON_DIR)
    ]) fs.rmSync(directory, { recursive: true, force: true });

    for (const category of Object.values(config.categories)) {
      for (const article of category.articles) {
        const source = path.resolve(contentRoot, category.path, article.path);
        this.articleLinks.set(source, this.articleRoute(source));
      }
    }
  }

  private processArticle(
    contentRoot: string,
    categoryRoot: string,
    article: ContentConfig['categories'][string]['articles'][number]
  ): void {
    const source = path.resolve(categoryRoot, article.path);
    const relativePath = path.relative(this.projectRoot, source);
    const fallbackDate = new Date().toISOString().slice(0, 10);
    let title = path.basename(article.path).replace(/\.(md|mdx)$/i, '');
    let content = '';
    let createdAt = fallbackDate;
    let lastUpdatedAt = fallbackDate;
    let authors: AuthorInfo[] = [];
    let generatedFiles: string[] = [];
    let usedImages: ImageReference[] = [];
    let compileError: string | undefined;

    try {
      if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
        throw new Error(`Article does not exist: ${source}`);
      }
      const { attributes, body, frontmatterLineCount } = parseFrontmatterDocument(
        fs.readFileSync(source, 'utf8')
      );
      validateFrontmatter(attributes, relativePath);
      if (!body.trim().startsWith('# ')) throw new Error(`${relativePath}: article must start with H1`);

      title = attributes.title || title;
      const { MarkdownCompiler } = require('../vmd_parser/remark_compiler');
      const compiler = new MarkdownCompiler(this, this.projectRoot);
      const result = compiler.compile(body, attributes, relativePath, frontmatterLineCount);
      content = result.html;
      title = result.title || title;
      createdAt = resolveDate(attributes.created_at || '', source, contentRoot, 'earliest');
      lastUpdatedAt = resolveDate(attributes.last_updated_at || '', source, contentRoot, 'latest');
      authors = resolveAuthors(attributes.authors, source, contentRoot);
      generatedFiles = result.generatedFiles;
      usedImages = result.usedImages;
    } catch (error) {
      // Article errors are visible on their own routes without stopping other pages.
      const articleError = error instanceof VmdError
        ? error
        : createVmdError(
            VmdErrorCode.BUILD_ERROR,
            { details: error instanceof Error ? error.message : String(error) },
            { file: relativePath }
          );
      compileError = articleError.format();
      console.error(compileError);
    }

    const outputDirectory = path.join(
      this.projectRoot,
      BUILD_CONFIG.APP_DIR,
      BUILD_CONFIG.OUT_DIR,
      path.basename(this.articleRoute(source))
    );
    fs.mkdirSync(outputDirectory, { recursive: true });
    fs.writeFileSync(path.join(outputDirectory, 'page.tsx'), generatePage({
      content,
      title,
      createdAt,
      lastUpdatedAt,
      authors,
      folderPath: path.dirname(article.path) === '.' ? '' : path.dirname(article.path),
      tags: article.tags,
      categoryName: this.categories[this.category] || this.category,
      compileError
    }));

    const folders = article.path.split('/').slice(0, -1);
    let navigation = this.navigation;
    for (const folder of folders) {
      let group = navigation.find(node => node.type === 'folder' && node.title === folder);
      if (!group) {
        group = {
          title: folder,
          type: 'folder',
          path: '',
          hash: '',
          mdPath: '',
          tsxPath: '',
          codeFiles: [],
          images: [],
          tags: [],
          children: []
        };
        navigation.push(group);
      }
      navigation = group.children;
    }
    navigation.push({
      title,
      type: 'page',
      path: this.articleRoute(source),
      hash: path.basename(this.articleRoute(source)),
      mdPath: relativePath,
      tsxPath: path.join(path.relative(this.projectRoot, outputDirectory), 'page.tsx'),
      codeFiles: generatedFiles.map((file: string) => ({
        originalPath: '',
        hashPath: path.join(BUILD_CONFIG.VMD_CODE_DIR, file)
      })),
      images: usedImages.map((image: ImageReference) => ({
        originalName: image.originalName,
        hashPath: path.join(BUILD_CONFIG.VMD_IMAGE_DIR, image.hashName)
      })),
      tags: article.tags,
      children: [],
      category: this.category,
      createdAt,
      lastUpdatedAt,
      author: authors,
      folderPath: folders.join('/')
    });
  }

  private generateIndex(): void {
    const title = this.category
      ? this.categories[this.category] || this.category
      : SITE_TITLE_BASE;
    const lines = [`# ${title}`, ''];
    let previousFolder = '';
    const visit = (nodes: NavigationNode[], folder = ''): void => {
      for (const node of nodes) {
        if (node.type === 'folder') visit(node.children, folder ? `${folder}/${node.title}` : node.title);
        else {
          if (folder && folder !== previousFolder) {
            lines.push(`## ${folder}`, '');
            previousFolder = folder;
          }
          lines.push(`- [${node.title.replace(/\[/g, '\\[').replace(/\]/g, '\\]')}](${node.path})`, '');
        }
      }
    };
    visit(this.navigation);
    const { MarkdownCompiler } = require('../vmd_parser/remark_compiler');
    const compiler = new MarkdownCompiler(this, this.projectRoot);
    const result = compiler.compile(lines.join('\n'), {}, 'index.md', 0);
    fs.writeFileSync(
      path.join(this.projectRoot, BUILD_CONFIG.APP_DIR, 'page.tsx'),
      generatePage({
        content: result.html,
        title: result.title || title,
        createdAt: new Date().toISOString().slice(0, 10),
        lastUpdatedAt: new Date().toISOString().slice(0, 10),
        authors: []
      })
    );
  }

  private articleRoute(source: string): string {
    const relative = path.relative(this.projectRoot, source);
    const hash = crypto.createHash('shake256', { outputLength: 4 }).update(relative).digest('hex');
    return `/${BUILD_CONFIG.OUT_DIR}/${hash}`;
  }

  private record(error: unknown, code: VmdErrorCode, location?: ErrorLocation): void {
    this.errors.push(error instanceof VmdError
      ? error
      : createVmdError(code, { details: error instanceof Error ? error.message : String(error) }, location));
  }
}

export default VmdUtil;
