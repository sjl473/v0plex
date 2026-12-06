import type { Root } from 'mdast';
import type { Node } from 'unist';
import {
  vmdChildren,
  type VmdFigureNode
} from './vmd_ir';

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
