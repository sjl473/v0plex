import { toMarkdown } from 'mdast-util-to-markdown';
import { gfmToMarkdown } from 'mdast-util-gfm';
import { mathToMarkdown } from 'mdast-util-math';
import { directiveToMarkdown } from 'mdast-util-directive';
import type { Image, Root } from 'mdast';
import type { Node, Parent } from 'unist';
import { parseVmd } from './remark_compiler';
import {
  vmdChildren,
  type VmdFigureNode
} from './vmd_ir';

/** Remove VMD-only wrappers while retaining their standard Markdown children. */
export function stripVmdWrappersInPlace(root: Root): Root {
  const transform = (node: Node): Node[] => {
    if (node.type === 'vmdCallout') {
      return (node as Parent).children.flatMap(transform);
    }
    if (node.type === 'vmdTable' && 'table' in node) {
      return [node.table as Node];
    }
    if (node.type === 'vmdFigure') {
      const figure = node as VmdFigureNode;
      const image: Image = {
        type: 'image',
        url: figure.url,
        alt: figure.alt,
        title: figure.title,
        position: figure.position
      };
      return [image];
    }
    if (node.type === 'vmdPost' && 'left' in node && 'right' in node) {
      return [
        ...(node.left as Parent).children.flatMap(transform),
        ...(node.right as Parent).children.flatMap(transform)
      ];
    }
    if ('children' in node) {
      (node as Parent).children = (node as Parent).children.flatMap(transform);
    }
    return [node];
  };

  root.children = root.children.flatMap(transform) as Root['children'];
  return root;
}

/** Rewrite real image/figure nodes only; code values are never scanned. */
export function rewriteImageUrlsInPlace(
  root: Root,
  rewrite: (url: string, image: Node) => string
): Root {
  const visit = (node: Node): void => {
    if ((node.type === 'image' || node.type === 'vmdFigure') && 'url' in node && typeof node.url === 'string') {
      node.url = rewrite(node.url, node);
    }
    for (const child of vmdChildren(node)) visit(child);
  };
  visit(root);
  return root;
}

export function serializeVmdMarkdown(root: Root): string {
  return toMarkdown(root, {
    extensions: [gfmToMarkdown(), mathToMarkdown(), directiveToMarkdown()]
  });
}

/** Compatibility helper for callers that still provide a Markdown string. */
export function stripVmdCustomTags(markdown: string): string {
  return serializeVmdMarkdown(stripVmdWrappersInPlace(parseVmd(markdown)));
}

function normalizeText(value: string): string {
  return value.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

function inlineText(node: Node): string {
  if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'inlineMath') {
    return 'value' in node && typeof node.value === 'string' ? node.value : '';
  }
  if (['image', 'imageReference', 'vmdFigure'].includes(node.type)) {
    return 'alt' in node && typeof node.alt === 'string' ? node.alt : '';
  }
  if (node.type === 'break') return ' ';
  return vmdChildren(node).map(child => inlineText(child)).join('');
}

/**
 * Extract normalized text per block. Newlines between blocks intentionally
 * prevent substring search from matching artificial phrases across blocks.
 */
export function extractSearchText(root: Root): string {
  const blocks: string[] = [];

  const visit = (node: Node): void => {
    if (node.type === 'vmdCallout' && 'attributes' in node) {
      const title = (node.attributes as Array<{ name: string; value: string | null }>)
        .find(attribute => attribute.name === 'title')?.value;
      if (title) blocks.push(normalizeText(title));
    }
    if (['paragraph', 'heading', 'tableCell'].includes(node.type)) {
      const value = normalizeText(inlineText(node));
      if (value) blocks.push(value);
      return;
    }
    if ((node.type === 'code' || node.type === 'math') && 'value' in node) {
      const value = normalizeText(typeof node.value === 'string' ? node.value : '');
      if (value) blocks.push(value);
      return;
    }
    if (node.type === 'vmdFigure') {
      const value = normalizeText((node as VmdFigureNode).alt);
      if (value) blocks.push(value);
      return;
    }
    if (node.type === 'definition' || node.type === 'html') return;
    for (const child of vmdChildren(node)) visit(child);
  };

  visit(root);
  return blocks.join('\n');
}
