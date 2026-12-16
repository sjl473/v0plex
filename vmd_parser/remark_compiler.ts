import crypto from 'crypto';
import path from 'path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import type {
  Blockquote,
  Code,
  Definition,
  Delete,
  Emphasis,
  FootnoteDefinition,
  FootnoteReference,
  Heading,
  Html,
  Image,
  ImageReference,
  InlineCode,
  Link,
  LinkReference,
  List,
  ListItem,
  Paragraph,
  Root,
  Strong,
  Table,
  TableCell,
  Text
} from 'mdast';
import type { Node, Parent, Point } from 'unist';
import type {
  FrontMatterAttributes,
  ImageReference as UsedImage,
  ProcessedMarkdown,
  VmdCompilerHost
} from './types';
import {
  normalizeVmdAst,
  postImages,
  vmdChildren,
  type VmdCalloutNode,
  type VmdFigureNode,
  type VmdNormalizeOptions,
  type VmdPostNode,
  type VmdTableNode
} from './vmd_ir';
import {
  createVmdError,
  VmdError,
  VmdErrorCode,
  type ErrorLocation
} from './errors';

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkDirective)
  .freeze();

export function parseVmdSyntax(markdown: string): Root {
  return processor.parse(markdown) as Root;
}

export function parseVmd(markdown: string, options: VmdNormalizeOptions = {}): Root {
  return normalizeVmdAst(parseVmdSyntax(markdown), { ...options, source: markdown });
}

interface CompilerOptions {
  util: VmdCompilerHost;
  currentFile?: string;
  frontmatterLineOffset?: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeJsxText(text: string): string {
  return text
    .replace(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/{/g, '&#123;')
    .replace(/}/g, '&#125;');
}

class RemarkRenderer {
  private readonly definitions = new Map<string, Definition>();
  private readonly footnoteDefinitions = new Map<string, FootnoteDefinition>();
  private readonly footnoteNumbers = new Map<string, number>();
  private readonly footnoteOrder: string[] = [];
  private readonly footnoteReferenceCounts = new Map<string, number>();
  private readonly footnoteReferenceIds = new Map<string, string[]>();
  private readonly footnoteReferenceElements = new WeakMap<FootnoteReference, string>();
  private readonly generatedFiles: string[] = [];
  private readonly usedImages: UsedImage[] = [];

  constructor(private readonly options: CompilerOptions) {}

  render(root: Root): ProcessedMarkdown {
    const collectDefinitions = (node: Node): void => {
      if (node.type === 'definition') {
        const definition = node as Definition;
        const key = definition.identifier.toLowerCase();
        // CommonMark: the first definition wins, regardless of definition order.
        if (!this.definitions.has(key)) this.definitions.set(key, definition);
      }
      if (node.type === 'footnoteDefinition') {
        const definition = node as FootnoteDefinition;
        const key = definition.identifier.toLowerCase();
        if (!this.footnoteDefinitions.has(key)) this.footnoteDefinitions.set(key, definition);
      }
      for (const child of vmdChildren(node)) collectDefinitions(child);
    };
    collectDefinitions(root);
    this.registerFootnoteReferences(root);
    // Discover references in reachable notes after all body references, so the
    // visible numbering stays stable even for nested or circular footnotes.
    for (let index = 0; index < this.footnoteOrder.length; index++) {
      const definition = this.footnoteDefinitions.get(this.footnoteOrder[index])!;
      for (const child of definition.children) this.registerFootnoteReferences(child);
    }

    return {
      html: this.renderChildren(root) + this.renderFootnotes(),
      title: this.documentTitle(root),
      generatedFiles: [...this.generatedFiles],
      usedImages: [...this.usedImages]
    };
  }

  private documentTitle(root: Root): string | undefined {
    const heading = root.children.find(node => node.type === 'heading' && node.depth === 1);
    if (!heading) return undefined;
    const text = (node: Node): string => {
      if (['text', 'inlineCode', 'inlineMath'].includes(node.type)) {
        return 'value' in node && typeof node.value === 'string' ? node.value : '';
      }
      if (['image', 'imageReference', 'vmdFigure'].includes(node.type)) {
        return 'alt' in node && typeof node.alt === 'string' ? node.alt : '';
      }
      return vmdChildren(node).map(child => text(child)).join('');
    };
    return text(heading).trim() || undefined;
  }

  private location(node?: Node, point?: Point): ErrorLocation {
    const start = point || node?.position?.start;
    return {
      file: this.options.currentFile || undefined,
      line: start?.line ? start.line + (this.options.frontmatterLineOffset || 0) : undefined,
      column: start?.column
    };
  }

  private fail(
    code: VmdErrorCode,
    details: Record<string, any>,
    node?: Node
  ): never {
    const location = this.location(node);
    throw createVmdError(
      code,
      { ...details, line: location.line },
      location
    );
  }

  private renderChildren(node: Parent): string {
    return (node.children as Node[]).map(child => this.renderNode(child)).join('');
  }

  private renderNode(node: Node): string {
    switch (node.type) {
      case 'root':
        return this.renderChildren(node as Root);
      case 'heading': {
        const current = node as Heading;
        const depth = Math.min(6, Math.max(1, current.depth));
        return `<H${depth}vmd>${this.renderChildren(current)}</H${depth}vmd>\n`;
      }
      case 'paragraph':
        return this.renderParagraph(node as Paragraph);
      case 'text':
        return escapeJsxText((node as Text).value);
      case 'strong':
        return this.renderStrong(node as Strong);
      case 'emphasis':
        return this.renderEmphasis(node as Emphasis);
      case 'delete':
        return `<Strikevmd>${this.renderChildren(node as Delete)}</Strikevmd>`;
      case 'inlineCode':
        return this.renderCode((node as InlineCode).value, null, true);
      case 'code': {
        const current = node as Code;
        return this.renderCode(current.value, current.lang || null, false);
      }
      case 'inlineMath':
        return this.renderMath((node as Text).value, true, node);
      case 'math':
        return this.renderMath((node as Text).value, false, node);
      case 'link':
        return this.renderLink(node as Link);
      case 'linkReference':
        return this.renderLinkReference(node as LinkReference);
      case 'footnoteReference':
        return this.renderFootnoteReference(node as FootnoteReference);
      case 'footnoteDefinition':
        // Referenced footnotes are collected and rendered together at the end.
        return '';
      case 'image':
        return this.renderImage(node as Image, 'Imgvmd');
      case 'imageReference':
        return this.renderImageReference(node as ImageReference);
      case 'list':
        return this.renderList(node as List);
      case 'listItem':
        return `<Livmd>${this.renderChildren(node as ListItem)}</Livmd>\n`;
      case 'blockquote':
        return `<Blockquotevmd>${this.renderChildren(node as Blockquote)}</Blockquotevmd>\n`;
      case 'break':
        return '<Brvmd></Brvmd>';
      case 'thematicBreak':
        return '<hr className="vmd-hr" />\n';
      case 'table':
        return this.renderTable(node as Table, false);
      case 'definition':
        return '';
      case 'html':
        return this.renderHtml(node as Html);
      case 'vmdCallout':
        return this.renderCallout(node as VmdCalloutNode);
      case 'vmdTable':
        return this.renderTable((node as VmdTableNode).table, (node as VmdTableNode).variant === 'simple');
      case 'vmdFigure':
        return this.renderFigure(node as VmdFigureNode);
      case 'vmdPost':
        return this.renderPost(node as VmdPostNode);
      default:
        return this.fail(
          VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
          { details: `Unsupported Markdown node: ${node.type}` },
          node
        );
    }
  }

  private renderParagraph(node: Paragraph): string {
    // A standalone Markdown image is a block in VMD, not a paragraph child.
    if (node.children.length === 1 &&
      (node.children[0].type === 'image' || node.children[0].type === 'imageReference')) {
      return `${this.renderNode(node.children[0])}\n`;
    }
    return `<Pvmd>${this.renderChildren(node)}</Pvmd>\n`;
  }

  private renderStrong(node: Strong): string {
    if (node.children.length === 1 && node.children[0].type === 'emphasis') {
      return `<Bolditvmd>${this.renderChildren(node.children[0])}</Bolditvmd>`;
    }
    return `<Boldvmd>${this.renderChildren(node)}</Boldvmd>`;
  }

  private renderEmphasis(node: Emphasis): string {
    if (node.children.length === 1 && node.children[0].type === 'strong') {
      return `<Bolditvmd>${this.renderChildren(node.children[0])}</Bolditvmd>`;
    }
    return `<Italicvmd>${this.renderChildren(node)}</Italicvmd>`;
  }

  private renderCode(text: string, language: string | null, inline: boolean): string {
    const hash = crypto.createHash('sha256').update(text).digest('hex');
    this.options.util.writeCodeFile(text, hash);
    this.generatedFiles.push(`${hash}.txt`);

    if (inline) {
      return `<Inlinecodevmd filePath="${hash}"></Inlinecodevmd>`;
    }
    if (language?.trim().toLowerCase() === 'mermaid') {
      // JSX attribute text collapses newlines. A JavaScript string literal keeps
      // the multiline grammar intact through the Babel page-generation step.
      return `<Mermaidvmd code={${JSON.stringify(text)}}></Mermaidvmd>\n`;
    }
    return `<Blockcodevmd language="${escapeHtml(language || 'text')}" filePath="${hash}"></Blockcodevmd>\n`;
  }

  private renderMath(formula: string, inline: boolean, node: Node): string {
    const dangerousPatterns = [
      /<script\b[^>]*>/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /&#x?\d+;/i
    ];
    if (dangerousPatterns.some(pattern => pattern.test(formula))) {
      this.fail(
        VmdErrorCode.MARKDOWN_XSS_DETECTED,
        { formula, pattern: 'unsafe math content' },
        node
      );
    }

    const tag = inline ? 'Inlinemathvmd' : 'Blockmathvmd';
    return `<${tag} formula="${escapeHtml(formula)}"></${tag}>${inline ? '' : '\n'}`;
  }

  private resolveLink(url: string, node: Node): string {
    const resolver = this.options.util.resolveArticleLink;
    const resolved = resolver?.call(this.options.util, url, this.options.currentFile);
    if (resolved === null) {
      return this.fail(
        VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
        { details: `Article link is not declared in v0plex.yaml: ${url}` },
        node
      );
    }
    return resolved || url;
  }

  private renderLink(node: Link): string {
    const title = node.title ? ` title="${escapeHtml(node.title)}"` : '';
    const href = this.resolveLink(node.url, node);
    return `<Avmd href="${escapeHtml(href)}"${title}>${this.renderChildren(node)}</Avmd>`;
  }

  private renderLinkReference(node: LinkReference): string {
    const definition = this.definitions.get(node.identifier.toLowerCase());
    if (!definition) {
      return this.fail(
        VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
        { details: `Unknown link definition: ${node.identifier}` },
        node
      );
    }
    const title = definition.title ? ` title="${escapeHtml(definition.title)}"` : '';
    const href = this.resolveLink(definition.url, node);
    return `<Avmd href="${escapeHtml(href)}"${title}>${this.renderChildren(node)}</Avmd>`;
  }

  private registerFootnoteReferences(node: Node): void {
    // Unreferenced definitions must not affect numbering or create endnotes.
    if (node.type === 'footnoteDefinition') return;
    if (node.type === 'footnoteReference') {
      const reference = node as FootnoteReference;
      const key = reference.identifier.toLowerCase();
      if (!this.footnoteDefinitions.has(key)) {
        this.fail(
          VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
          { details: `Unknown footnote definition: ${reference.identifier}` },
          reference
        );
      }

      let number = this.footnoteNumbers.get(key);
      if (!number) {
        number = this.footnoteNumbers.size + 1;
        this.footnoteNumbers.set(key, number);
        this.footnoteOrder.push(key);
      }

      const count = (this.footnoteReferenceCounts.get(key) || 0) + 1;
      this.footnoteReferenceCounts.set(key, count);
      const referenceId = `user-content-fnref-${number}${count > 1 ? `-${count}` : ''}`;
      const referenceIds = this.footnoteReferenceIds.get(key) || [];
      referenceIds.push(referenceId);
      this.footnoteReferenceIds.set(key, referenceIds);
      this.footnoteReferenceElements.set(reference, referenceId);
    }
    for (const child of vmdChildren(node)) this.registerFootnoteReferences(child);
  }

  private renderFootnoteReference(node: FootnoteReference): string {
    const number = this.footnoteNumbers.get(node.identifier.toLowerCase())!;
    const referenceId = this.footnoteReferenceElements.get(node)!;
    return `<FootnoteRefvmd id="${referenceId}" href="#user-content-fn-${number}">${number}</FootnoteRefvmd>`;
  }

  private renderFootnotes(): string {
    if (this.footnoteOrder.length === 0) return '';

    const items: string[] = [];
    for (let index = 0; index < this.footnoteOrder.length; index++) {
      const key = this.footnoteOrder[index];
      const number = this.footnoteNumbers.get(key)!;
      const definition = this.footnoteDefinitions.get(key)!;
      const referenceIds = this.footnoteReferenceIds.get(key) || [];
      const backlinks = referenceIds.map((referenceId, referenceIndex) => {
        const suffix = referenceIds.length > 1 ? `-${referenceIndex + 1}` : '';
        const label = `Back to reference ${number}${suffix}`;
        return `<FootnoteBacklinkvmd href="#${referenceId}" label="${label}"></FootnoteBacklinkvmd>`;
      }).join('');

      const lastIndex = definition.children.length - 1;
      const content = definition.children.map((child, childIndex) => {
        if (childIndex === lastIndex && child.type === 'paragraph') {
          return `<Pvmd>${this.renderChildren(child as Paragraph)}${backlinks}</Pvmd>\n`;
        }
        return this.renderNode(child);
      }).join('') || backlinks;

      items.push(`<Footnotevmd id="user-content-fn-${number}">${content}</Footnotevmd>\n`);
    }

    return `<Footnotesvmd>${items.join('')}</Footnotesvmd>\n`;
  }

  private renderImageReference(node: ImageReference): string {
    const definition = this.definitions.get(node.identifier.toLowerCase());
    if (!definition) {
      return this.fail(
        VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
        { details: `Unknown image definition: ${node.identifier}` },
        node
      );
    }
    return this.renderImage({
      type: 'image',
      url: definition.url,
      title: definition.title,
      alt: node.alt,
      position: node.position
    }, 'Imgvmd');
  }

  private imageAttributes(node: Image): { src: string; alt: string; title: string } {
    this.options.util.validateImageExists(node.url, this.location(node));
    let src = node.url;
    const hash = this.options.util.processImageAndGetHash(node.url, this.options.currentFile);
    if (hash) {
      const ext = path.extname(node.url).toLowerCase();
      const hashName = `${hash}${ext}`;
      src = this.options.util.getImageWebPath(hashName);
      this.usedImages.push({ originalName: path.basename(node.url), hashName });
    }
    return {
      src,
      alt: node.alt ? ` alt="${escapeHtml(node.alt)}"` : '',
      title: node.title ? ` title="${escapeHtml(node.title)}"` : ''
    };
  }

  private renderImage(node: Image, tag: 'Imgvmd' | 'Smallimgvmd'): string {
    const { src, alt, title } = this.imageAttributes(node);
    return `<${tag} src="${escapeHtml(src)}"${alt}${title}></${tag}>`;
  }

  private renderList(node: List): string {
    const tag = node.ordered ? 'Olvmd' : 'Ulvmd';
    const body = node.children.map(item => this.renderNode(item)).join('');
    return `<${tag}>${body}</${tag}>\n`;
  }

  private renderHtml(node: Html): string {
    return this.fail(
      VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
      { details: 'HTML syntax is not supported; use VMD directives' },
      node
    );
  }

  private renderTable(node: Table, grid: boolean): string {
    const prefix = grid ? 'Tablegrid' : 'Table';
    const [header, ...body] = node.children;

    const renderRow = (row: Table['children'][number], isHeader: boolean) => {
      const cells = row.children.map((cell: TableCell, index: number) => {
        const alignment = node.align?.[index];
        const align = alignment ? ` align="${alignment}"` : '';
        const header = isHeader ? ' header="true"' : '';
        return `<${prefix}cellvmd${header}${align}>${this.renderChildren(cell)}</${prefix}cellvmd>`;
      }).join('');
      return `<${prefix}rowvmd>${cells}</${prefix}rowvmd>`;
    };

    const head = header
      ? `<${prefix}headvmd>${renderRow(header, true)}</${prefix}headvmd>`
      : '';
    const bodyHtml = body.length
      ? `<${prefix}bodyvmd>${body.map(row => renderRow(row, false)).join('')}</${prefix}bodyvmd>`
      : '';
    return `<${prefix}vmd>\n${head}\n${bodyHtml}\n</${prefix}vmd>\n`;
  }

  private renderCallout(node: VmdCalloutNode): string {
    const component = `${node.kind.charAt(0).toUpperCase()}${node.kind.slice(1)}vmd`;
    const attributes = node.attributes.map(attribute => {
      return attribute.value == null
        ? ` ${attribute.name}`
        : ` ${attribute.name}="${escapeHtml(attribute.value)}"`;
    }).join('');
    const newline = node.flow ? '\n' : '';
    return `<${component}${attributes}>${this.renderChildren(node)}</${component}>${newline}`;
  }

  private renderFigure(node: VmdFigureNode): string {
    return this.renderImage({
      type: 'image',
      url: node.url,
      alt: node.alt,
      title: node.title,
      position: node.position
    }, node.size === 'small' ? 'Smallimgvmd' : 'Imgvmd');
  }

  private renderPost(node: VmdPostNode): string {
    const leftHtml = this.renderChildren(node.left);
    const rightHtml = postImages(node)
      .map(image => this.renderImage(image, 'Imgvmd'))
      .join('\n');
    return `<Postvmd>\n<Lftvmd>\n${leftHtml}</Lftvmd>\n<Rtvmd>\n${rightHtml}\n</Rtvmd>\n</Postvmd>\n`;
  }

}

export function compileVmdAst(
  root: Root,
  options: CompilerOptions
): ProcessedMarkdown {
  return new RemarkRenderer(options).render(root);
}

export function compileWithRemark(
  markdownBody: string,
  options: CompilerOptions
): ProcessedMarkdown {
  const location: ErrorLocation = options.currentFile ? { file: options.currentFile } : {};

  try {
    const ast = parseVmd(markdownBody, {
      file: options.currentFile,
      frontmatterLineOffset: options.frontmatterLineOffset
    });
    return compileVmdAst(ast, options);
  } catch (error) {
    if (error instanceof VmdError) throw error;

    const candidate = error as { line?: number; column?: number; message?: string };
    if (candidate.line) {
      location.line = candidate.line + (options.frontmatterLineOffset || 0);
      location.column = candidate.column;
    }
    throw createVmdError(
      VmdErrorCode.MARKDOWN_COMPILE_ERROR,
      { details: error instanceof Error ? error.message : String(error) },
      location,
      error instanceof Error ? error : undefined
    );
  }
}

/** Compiler facade backed by host services supplied by the web generator. */
export class MarkdownCompiler {
  constructor(
    private readonly util: VmdCompilerHost,
    _projectRoot: string
  ) {}

  public compile(
    markdownBody: string,
    _attributes: FrontMatterAttributes,
    filePath?: string,
    frontmatterLineCount?: number
  ): ProcessedMarkdown {
    return compileWithRemark(markdownBody, {
      util: this.util,
      currentFile: filePath,
      frontmatterLineOffset: frontmatterLineCount
    });
  }
}
