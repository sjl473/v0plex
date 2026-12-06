import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseFrontmatterDocument } from '../../vmd_parser/frontmatter';
import { parseVmd } from '../../vmd_parser/remark_compiler';
import {
  VMD_IR_VERSION,
  vmdChildren,
  type VmdCalloutNode,
  type VmdPostNode
} from '../../vmd_parser/vmd_ir';

test('callout IR has explicit kind, title, flow, and children', () => {
  const callout = parseVmd(':::info[Title]\nSome **bold**.\n:::\n').children[0] as unknown as VmdCalloutNode;
  assert.equal(callout.type, 'vmdCallout');
  assert.equal(callout.kind, 'info');
  assert.equal(callout.flow, true);
  assert.deepEqual(callout.attributes, [{ name: 'title', value: 'Title' }]);
  assert.equal(callout.children[0].type, 'paragraph');
});

test('Post IR has explicit left/right sections and no directive nodes', () => {
  const post = parseVmd([
    '::::post',
    ':::left',
    'Left.',
    ':::',
    ':::right',
    '![a](a.png)',
    ':::',
    '::::',
    ''
  ].join('\n')).children[0] as unknown as VmdPostNode;

  assert.equal(post.type, 'vmdPost');
  assert.equal(post.left.role, 'left');
  assert.equal(post.right.role, 'right');
  assert.equal(post.right.children[0].type, 'paragraph');
});

test('canonical IR is versioned and the complete fixture has no directive nodes', () => {
  const source = fs.readFileSync(path.resolve(__dirname, 'fixtures/all-syntax.md'), 'utf8');
  const root = parseVmd(parseFrontmatterDocument(source).body);
  assert.equal(root.data?.vmdIrVersion, VMD_IR_VERSION);

  const visit = (node: any): void => {
    assert.ok(!node.type.endsWith('Directive'), `unexpected ${node.type}`);
    assert.notEqual(node.type, 'html');
    for (const child of vmdChildren(node)) visit(child);
  };
  visit(root);
});
