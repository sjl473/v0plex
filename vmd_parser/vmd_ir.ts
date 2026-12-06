import type { Code, Image, Root, Table, Text } from 'mdast';
import type { Node, Parent, Position } from 'unist';
import type {
  ContainerDirective,
  LeafDirective,
  TextDirective
} from 'mdast-util-directive';
import {
  createVmdError,
  VmdErrorCode,
  type ErrorLocation
} from './vmd_util';

export interface VmdAttribute {
  name: string;
  value: string | null;
}

interface IrBase {
  position?: Position;
}

export interface VmdCalloutNode extends IrBase {
  type: 'vmdCallout';
  kind: 'info' | 'warning' | 'success';
  attributes: VmdAttribute[];
  flow: boolean;
  children: Node[];
}

export interface VmdTableNode extends IrBase {
  type: 'vmdTable';
  variant: 'paginated' | 'simple';
  table: Table;
}

export interface VmdFigureNode extends IrBase {
  type: 'vmdFigure';
  url: string;
  alt: string;
  title: string | null;
  size: 'default' | 'small';
}

export interface VmdPostSectionNode extends IrBase {
  type: 'vmdPostSection';
  role: 'left' | 'right';
  children: Node[];
}

export interface VmdPostNode extends IrBase {
  type: 'vmdPost';
  left: VmdPostSectionNode;
  right: VmdPostSectionNode;
}

export type VmdIrNode =
  | VmdCalloutNode
  | VmdTableNode
  | VmdFigureNode
  | VmdPostSectionNode
  | VmdPostNode;

export const VMD_IR_VERSION = 1;

declare module 'mdast' {
  interface RootData {
    vmdIrVersion?: number;
  }
}

export interface VmdNormalizeOptions {
  file?: string;
  frontmatterLineOffset?: number;
  source?: string;
}

type VmdContainer = ContainerDirective | LeafDirective | TextDirective;

function isContainer(node: Node): node is VmdContainer {
  return node.type === 'containerDirective' || node.type === 'leafDirective' || node.type === 'textDirective';
}

function isBlankText(node: Node): boolean {
  return node.type === 'text' && 'value' in node && !(node.value as string).trim();
}

/** Children across both standard mdast and canonical VMD IR nodes. */
export function vmdChildren(node: Node): Node[] {
  if (node.type === 'vmdPost') {
    const post = node as VmdPostNode;
    return [post.left, post.right];
  }
  if (node.type === 'vmdTable') return [(node as VmdTableNode).table];
  return 'children' in node ? (node as Parent).children as Node[] : [];
}

class Normalizer {
  constructor(private readonly options: VmdNormalizeOptions) {}

  normalize(root: Root): Root {
    root.children = this.nodes(root.children) as Root['children'];
    root.data = { ...root.data, vmdIrVersion: VMD_IR_VERSION };
    return root;
  }

  private fail(
    code: VmdErrorCode,
    details: Record<string, unknown>,
    node: Node
  ): never {
    const location: ErrorLocation = {
      file: this.options.file,
      line: node.position?.start.line
        ? node.position.start.line + (this.options.frontmatterLineOffset || 0)
        : undefined,
      column: node.position?.start.column
    };
    throw createVmdError(
      code,
      { ...details, line: location.line },
      location
    );
  }

  private contentChildren(node: VmdContainer): Node[] {
    return (node.children as Node[]).filter(child => {
      const data = child.data as { directiveLabel?: boolean } | undefined;
      return !data?.directiveLabel;
    });
  }

  private directiveLabel(node: VmdContainer): string {
    const label = (node.children as Node[]).find(child => {
      const data = child.data as { directiveLabel?: boolean } | undefined;
      return data?.directiveLabel;
    });
    if (!label) return '';
    const text = (current: Node): string => {
      if (current.type === 'text' && 'value' in current) return String(current.value);
      return vmdChildren(current).map(text).join('');
    };
    return text(label);
  }

  private normalizedChildren(node: VmdContainer): Node[] {
    return this.nodes(this.contentChildren(node), node);
  }

  private nodes(nodes: Node[], parent?: VmdContainer): Node[] {
    this.validateTableSpacing(nodes, parent);
    return nodes.map(child => this.node(child));
  }

  private validateTableSpacing(nodes: Node[], parent?: VmdContainer): void {
    const isTable = (node: Node): boolean =>
      node.type === 'table';

    for (let index = 0; index < nodes.length; index++) {
      const current = nodes[index];
      if (!isTable(current)) continue;
      const previous = nodes[index - 1];
      const next = nodes[index + 1];

      if (previous && current.position && previous.position &&
        current.position.start.line - previous.position.end.line < 2) {
        this.fail(VmdErrorCode.TABLE_SPACING_REQUIRED, { side: 'before' }, current);
      }
      if (next && current.position && next.position &&
        next.position.start.line - current.position.end.line < 2) {
        this.fail(VmdErrorCode.TABLE_SPACING_REQUIRED, { side: 'after' }, current);
      }
      if (index === 0 && parent && current.position && parent.position &&
        current.position.start.line - parent.position.start.line < 2) {
        this.fail(VmdErrorCode.TABLE_SPACING_REQUIRED, { side: 'after the opening fence before' }, current);
      }
      if (index === nodes.length - 1 && parent && current.position && parent.position &&
        parent.position.end.line - current.position.end.line < 2) {
        this.fail(VmdErrorCode.TABLE_SPACING_REQUIRED, { side: 'before the closing fence after' }, current);
      }
    }
  }

  private node(node: Node): Node {
    if (node.type.startsWith('vmd')) return node;
    if (!isContainer(node)) {
      if (node.type === 'text') this.validateCodeSpan(node as Text);
      if (node.type === 'code') this.validateCodeFence(node as Code);
      if ('children' in node) {
        const parent = node as Parent;
        parent.children = this.nodes(parent.children);
      }
      if (node.type === 'table') {
        this.validateTable(node as Table);
        return {
          type: 'vmdTable',
          variant: (node as Table).align?.some(alignment => alignment !== null)
            ? 'simple'
            : 'paginated',
          table: node as Table,
          position: node.position
        } as VmdTableNode;
      }
      return node;
    }

    const name = node.name?.toLowerCase() || '';
    if (['info', 'warning', 'success'].includes(name)) {
      return this.callout(node, name as VmdCalloutNode['kind']);
    }
    if (name === 'thumb') return this.figure(node);
    if (name === 'post') return this.post(node);
    if (name === 'left' || name === 'right') {
      return this.fail(
        VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING,
        { outerTag: 'none (root level)', innerTag: name },
        node
      );
    }
    return this.fail(
      VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
      { details: `Unknown VMD directive: ${node.name}` },
      node
    );
  }

  private nodeAtOffset(node: Node, offset: number): Node {
    if (!this.options.source) return node;
    const before = this.options.source.slice(0, offset).split('\n');
    return {
      type: node.type,
      position: {
        start: {
          line: before.length,
          column: before[before.length - 1].length + 1,
          offset
        },
        end: node.position?.end || node.position?.start
      }
    } as Node;
  }

  private validateCodeSpan(node: Text): void {
    const source = this.options.source;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (!source || start == null || end == null) return;
    const raw = source.slice(start, end);

    for (let index = 0; index < raw.length; index++) {
      if (raw[index] !== '`') continue;
      let slashes = 0;
      for (let cursor = index - 1; cursor >= 0 && raw[cursor] === '\\'; cursor--) slashes++;
      if (slashes % 2 === 1) continue;
      this.fail(VmdErrorCode.MARKDOWN_UNCLOSED_CODE_SPAN, {}, this.nodeAtOffset(node, start + index));
    }
  }

  private validateCodeFence(node: Code): void {
    const source = this.options.source;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (!source || start == null || end == null) return;
    const marker = source[start];
    if (marker !== '`' && marker !== '~') return;

    let length = 0;
    while (source[start + length] === marker) length++;
    const raw = source.slice(start, end);
    const closing = new RegExp(
      `\\r?\\n(?:[ \\t]*>[ \\t]?)*[ \\t]*${marker}{${length},}[ \\t]*$`
    );
    if (!closing.test(raw)) {
      this.fail(VmdErrorCode.MARKDOWN_UNCLOSED_CODE_FENCE, {}, node);
    }
  }

  private validateTable(table: Table): void {
    if (table.children.length === 0 || table.children.some(row => row.type !== 'tableRow') ||
      table.children.some(row => row.children.some(cell => cell.type !== 'tableCell'))) {
      this.fail(VmdErrorCode.TABLE_INVALID_CONTENT, {}, table);
    }
    const visit = (current: Node): void => {
      if (current.type === 'image' || current.type === 'imageReference' || current.type === 'vmdFigure') {
        this.fail(VmdErrorCode.TABLE_DISALLOWED_IMAGE, {}, current);
      }
      if (current.type === 'list') this.fail(VmdErrorCode.TABLE_DISALLOWED_LIST, {}, current);
      if (current.type === 'blockquote') this.fail(VmdErrorCode.TABLE_DISALLOWED_BLOCKQUOTE, {}, current);
      if (current.type === 'code') this.fail(VmdErrorCode.TABLE_DISALLOWED_CODE_BLOCK, {}, current);
      if (current.type === 'math') this.fail(VmdErrorCode.TABLE_DISALLOWED_BLOCK_MATH, {}, current);
      if (current.type === 'html') this.fail(VmdErrorCode.TABLE_DISALLOWED_BLOCK_ELEMENT, {}, current);
      for (const child of vmdChildren(current)) visit(child);
    };
    visit(table);
  }

  private callout(node: VmdContainer, kind: VmdCalloutNode['kind']): VmdCalloutNode {
    const rejectProtected = (current: Node): void => {
      if ((isContainer(current) && ['post', 'left', 'right'].includes(current.name?.toLowerCase() || '')) ||
        current.type === 'vmdPost') {
        this.fail(
          VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING,
          { outerTag: kind, innerTag: isContainer(current) ? current.name?.toLowerCase() : 'post' },
          current
        );
      }
      if (current.type === 'table' || current.type === 'vmdTable') {
        this.fail(VmdErrorCode.EXTENSION_CALLOUT_TABLE, { kind }, current);
      }
      if (current.type === 'code') {
        this.fail(VmdErrorCode.EXTENSION_CALLOUT_CODE_BLOCK, { kind }, current);
      }
      if (current.type === 'math') {
        this.fail(VmdErrorCode.EXTENSION_CALLOUT_BLOCK_MATH, { kind }, current);
      }
      if (current.type === 'image' || current.type === 'imageReference' ||
        (current.type === 'vmdFigure' && (current as VmdFigureNode).size !== 'small')) {
        this.fail(VmdErrorCode.EXTENSION_CALLOUT_IMAGE, { kind }, current);
      }
      for (const child of vmdChildren(current)) rejectProtected(child);
    };
    for (const child of this.contentChildren(node)) rejectProtected(child);

    const children = this.normalizedChildren(node);
    const attributes: VmdAttribute[] = [];
    if (Object.keys(node.attributes || {}).length > 0) {
      this.fail(
        VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
        { details: `${kind} accepts a label, not attributes` },
        node
      );
    }
    const label = this.directiveLabel(node);
    if (label) attributes.push({ name: 'title', value: label });
    if (children.filter(child => !isBlankText(child)).length === 0) {
      this.fail(VmdErrorCode.EXTENSION_EMPTY_CUSTOM_BLOCK, { blockName: kind }, node);
    }

    const check = (current: Node): void => {
      if (current.type === 'vmdPost') {
        this.fail(
          VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING,
          { outerTag: kind, innerTag: 'post' },
          current
        );
      }
      for (const child of vmdChildren(current)) check(child);
    };
    for (const child of children) check(child);
    return {
      type: 'vmdCallout',
      kind,
      attributes,
      flow: node.type !== 'textDirective',
      children,
      position: node.position
    };
  }

  private figure(node: VmdContainer): VmdFigureNode {
    const src = node.attributes?.src;
    const alt = node.attributes?.alt;
    if (!src || !alt) {
      this.fail(
        VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
        { details: 'thumb requires non-empty src and alt attributes' },
        node
      );
    }
    const allowed = new Set(['src', 'alt', 'title']);
    for (const name of Object.keys(node.attributes || {})) {
      if (!allowed.has(name)) {
        this.fail(
          VmdErrorCode.MARKDOWN_SYNTAX_ERROR,
          { details: `Unknown thumb attribute: ${name}` },
          node
        );
      }
    }
    return {
      type: 'vmdFigure',
      url: src,
      alt,
      title: node.attributes?.title || null,
      size: 'small',
      position: node.position
    };
  }

  private post(node: VmdContainer): VmdPostNode {
    const meaningful = this.contentChildren(node).filter(child => !isBlankText(child));
    const sections = meaningful.filter(isContainer);
    const left = sections.filter(child => child.name?.toLowerCase() === 'left');
    const right = sections.filter(child => child.name?.toLowerCase() === 'right');
    if (left.length !== 1 || right.length !== 1 || meaningful.length !== 2) {
      this.fail(VmdErrorCode.EXTENSION_POST_MISSING_TAGS, {}, node);
    }

    const leftChildren = this.nodes(this.contentChildren(left[0]), left[0]);
    const leftNode: VmdPostSectionNode = {
      type: 'vmdPostSection',
      role: 'left',
      children: leftChildren,
      position: left[0].position
    };
    this.validateLeft(leftNode);

    const rightNode: VmdPostSectionNode = {
      type: 'vmdPostSection',
      role: 'right',
      children: this.normalizedChildren(right[0]),
      position: right[0].position
    };
    this.validateRight(rightNode);
    return { type: 'vmdPost', left: leftNode, right: rightNode, position: node.position };
  }

  private validateLeft(node: VmdPostSectionNode): void {
    const visit = (current: Node): void => {
      if (current.type === 'code') this.fail(VmdErrorCode.EXTENSION_POST_LFT_CODE_BLOCK, {}, current);
      if (current.type === 'math') this.fail(VmdErrorCode.EXTENSION_POST_LFT_BLOCK_MATH, {}, current);
      if (current.type === 'vmdFigure') {
        this.fail(VmdErrorCode.EXTENSION_POST_LFT_DISALLOWED_TAG, { tag: 'thumb' }, current);
      }
      if (current.type === 'image' || current.type === 'imageReference') {
        this.fail(VmdErrorCode.EXTENSION_POST_LFT_IMAGE, {}, current);
      }
      if (current.type === 'blockquote') this.fail(VmdErrorCode.EXTENSION_POST_LFT_BLOCKQUOTE, {}, current);
      if (current.type === 'vmdPost' || current.type === 'vmdCallout') {
        this.fail(
          VmdErrorCode.EXTENSION_POST_LFT_DISALLOWED_TAG,
          { tag: current.type === 'vmdPost' ? 'post' : 'callout' },
          current
        );
      }
      for (const child of vmdChildren(current)) visit(child);
    };
    for (const child of node.children) visit(child);
  }

  private validateRight(node: VmdPostSectionNode): void {
    const images: Image[] = [];
    const visit = (current: Node): void => {
      if (current.type === 'image') {
        const image = current as Image;
        if (!image.alt) this.fail(VmdErrorCode.EXTENSION_POST_MISSING_ALT, { src: image.url }, image);
        images.push(image);
        return;
      }
      if (isBlankText(current) || current.type === 'paragraph' || current.type === 'break') {
        for (const child of vmdChildren(current)) visit(child);
        return;
      }
      this.fail(
        VmdErrorCode.EXTENSION_POST_INVALID_CONTENT,
        { type: 'text_not_allowed', content: current.type },
        current
      );
    };
    for (const child of node.children) visit(child);
    if (images.length === 0) this.fail(VmdErrorCode.EXTENSION_POST_MISSING_IMAGE, {}, node);
  }
}

export function normalizeVmdAst(root: Root, options: VmdNormalizeOptions = {}): Root {
  return new Normalizer(options).normalize(root);
}

export function postImages(post: VmdPostNode): Image[] {
  const images: Image[] = [];
  const visit = (node: Node): void => {
    if (node.type === 'image') images.push(node as Image);
    for (const child of vmdChildren(node)) visit(child);
  };
  visit(post.right);
  return images;
}
