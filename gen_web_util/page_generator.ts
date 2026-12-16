import { parse } from '@babel/parser';
import generate from '@babel/generator';
import * as t from '@babel/types';
import { SITE_TITLE_BASE } from '../config/min-site.config';
import { getStrings } from '../config/site.config';
import type { AuthorInfo } from '../vmd_parser/types';

const VMD_COMPONENTS = [
  'H1vmd', 'H2vmd', 'H3vmd', 'H4vmd', 'H5vmd', 'H6vmd',
  'Pvmd', 'Boldvmd', 'Italicvmd', 'Bolditvmd', 'Strikevmd', 'Brvmd',
  'Ulvmd', 'Livmd', 'Olvmd', 'Avmd',
  'FootnoteRefvmd', 'Footnotesvmd', 'Footnotevmd', 'FootnoteBacklinkvmd',
  'Imgvmd', 'Smallimgvmd',
  'Inlinecodevmd', 'Blockcodevmd', 'Inlinemathvmd', 'Blockmathvmd', 'Mermaidvmd',
  'Blockquotevmd', 'Infovmd', 'Warningvmd', 'Successvmd',
  'Postvmd', 'Lftvmd', 'Rtvmd',
  'Tablevmd', 'Tableheadvmd', 'Tablebodyvmd', 'Tablerowvmd', 'Tablecellvmd',
  'Tablegridvmd', 'Tablegridheadvmd', 'Tablegridbodyvmd',
  'Tablegridrowvmd', 'Tablegridcellvmd', 'Breadcrumbvmd', 'Tagvmd'
] as const;

export interface PageGeneratorInput {
  content: string;
  title: string;
  createdAt: string;
  lastUpdatedAt: string;
  authors: AuthorInfo[];
  folderPath?: string;
  tags?: string[];
  categoryName?: string;
  /** Render a non-fatal article compilation error instead of article content. */
  compileError?: string;
}

function attribute(name: string, value: string): t.JSXAttribute {
  return t.jsxAttribute(t.jsxIdentifier(name), t.stringLiteral(value));
}

function arrayAttribute(name: string, values: string[]): t.JSXAttribute {
  return t.jsxAttribute(
    t.jsxIdentifier(name),
    t.jsxExpressionContainer(t.arrayExpression(values.map(value => t.stringLiteral(value))))
  );
}

function authorsAttribute(authors: AuthorInfo[]): t.JSXAttribute {
  return t.jsxAttribute(
    t.jsxIdentifier('authors'),
    t.jsxExpressionContainer(t.arrayExpression(authors.map(author =>
      t.objectExpression([
        t.objectProperty(t.identifier('name'), t.stringLiteral(author.name)),
        ...(author.email
          ? [t.objectProperty(t.identifier('email'), t.stringLiteral(author.email))]
          : []),
        ...(author.github
          ? [t.objectProperty(t.identifier('github'), t.stringLiteral(author.github))]
          : [])
      ])
    )))
  );
}

function styleAttribute(properties: Record<string, string | number>): t.JSXAttribute {
  return t.jsxAttribute(
    t.jsxIdentifier('style'),
    t.jsxExpressionContainer(t.objectExpression(
      Object.entries(properties).map(([name, value]) =>
        t.objectProperty(t.identifier(name), typeof value === 'number' ? t.numericLiteral(value) : t.stringLiteral(value))
      ))
    )
  );
}

function element(
  name: string,
  attributes: t.JSXAttribute[] = [],
  children: t.JSXElement['children'] = []
): t.JSXElement {
  return t.jsxElement(
    t.jsxOpeningElement(t.jsxIdentifier(name), attributes, false),
    t.jsxClosingElement(t.jsxIdentifier(name)),
    children
  );
}

function selfClosing(name: string, attributes: t.JSXAttribute[] = []): t.JSXElement {
  return t.jsxElement(
    t.jsxOpeningElement(t.jsxIdentifier(name), attributes, true),
    null,
    []
  );
}

function parseContent(content: string): t.JSXFragment {
  const program = parse(`const __VMD = <>${content}</>;`, {
    sourceType: 'module',
    plugins: ['jsx']
  }).program;
  const declaration = program.body[0] as t.VariableDeclaration;
  return declaration.declarations[0].init as t.JSXFragment;
}

function usedComponents(fragment: t.JSXFragment): Set<string> {
  const used = new Set<string>();
  const visit = (node: t.Node): void => {
    if (t.isJSXElement(node) && t.isJSXIdentifier(node.openingElement.name)) {
      used.add(node.openingElement.name.name);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) {
          if (child && typeof child === 'object' && 'type' in child) visit(child as t.Node);
        }
      } else if (value && typeof value === 'object' && 'type' in value) {
        visit(value as t.Node);
      }
    }
  };
  visit(fragment);
  return used;
}

function importNamed(module: string, names: string[]): t.ImportDeclaration | null {
  if (!names.length) return null;
  return t.importDeclaration(
    names.map(name => t.importSpecifier(t.identifier(name), t.identifier(name))),
    t.stringLiteral(module)
  );
}

function importDefault(module: string, name: string): t.ImportDeclaration {
  return t.importDeclaration([t.importDefaultSpecifier(t.identifier(name))], t.stringLiteral(module));
}

/** Generate a Next.js Server Component and metadata through Babel's TSX AST. */
export function generatePage(input: PageGeneratorInput): string {
  const source = input.compileError === undefined
    ? input.content
    : `<H1vmd>${getStrings().code.compileError}</H1vmd><pre>{${JSON.stringify(input.compileError)}}</pre>`;
  const content = parseContent(source);
  const used = usedComponents(content);


  const tags = input.tags || [];
  const metadataChildren: t.JSXElement['children'] = [];
  if (tags.length) metadataChildren.push(selfClosing('Tagvmd', [arrayAttribute('tags', tags)]));
  metadataChildren.push(selfClosing('PageDates', [
    attribute('publishedAt', input.createdAt),
    attribute('updatedAt', input.lastUpdatedAt),
    authorsAttribute(input.authors)
  ]));
  const metadata = element('div', [attribute('className', 'v0plex-article-meta')], metadataChildren);

  const breadcrumbItems = [
    ...(input.categoryName ? [input.categoryName] : []),
    ...(input.folderPath || '').split('/').filter(Boolean)
  ];
  const breadcrumb = breadcrumbItems.length
    ? element('div', [attribute('className', 'v0plex-breadcrumb-section')], [
        selfClosing('Breadcrumbvmd', [arrayAttribute('items', breadcrumbItems)])
      ])
    : null;

  const contentChildren = [...content.children];
  const h1Index = contentChildren.findIndex(child =>
    t.isJSXElement(child) &&
    t.isJSXIdentifier(child.openingElement.name) &&
    child.openingElement.name.name === 'H1vmd'
  );
  contentChildren.splice(h1Index >= 0 ? h1Index + 1 : 0, 0,
    ...(breadcrumb ? [breadcrumb] : []), metadata);

  const contentContainer = element('div', [
    attribute('className', 'page-typography-content'),
    styleAttribute({ flex: 1 })
  ], contentChildren);
  const editContainer = element('div', [
    styleAttribute({ marginTop: 'auto', paddingTop: '0.5rem' })
  ], [selfClosing('EditThisPage')]);
  const pageContainer = element('div', [
    attribute('className', 'v0plex-content'),
    styleAttribute({ display: 'flex', flexDirection: 'column', minHeight: '100%' })
  ], [contentContainer, editContainer]);
  const provider = element('VmdThemeProvider', [], [pageContainer]);

  const statements: t.Statement[] = [];
  const vmdImports = importNamed(
    '@/components/vmd/vmdimporter',
    VMD_COMPONENTS.filter(name => used.has(name) || name === 'Breadcrumbvmd' && breadcrumb || name === 'Tagvmd' && tags.length)
  );
  if (vmdImports) statements.push(vmdImports);
  statements.push(importNamed('@/components/vmd/vmd-theme-context', ['VmdThemeProvider'])!);
  statements.push(importDefault('@/components/common/last-updated-at', 'PageDates'));
  statements.push(importDefault('@/components/common/edit-this-page', 'EditThisPage'));

  const pageTitle = input.title && input.title !== SITE_TITLE_BASE
    ? `${SITE_TITLE_BASE} | ${input.title}`
    : SITE_TITLE_BASE;
  const metadataExport = t.exportNamedDeclaration(t.variableDeclaration('const', [
    t.variableDeclarator(t.identifier('metadata'),
      t.objectExpression([
        t.objectProperty(t.identifier('title'), t.stringLiteral(pageTitle))
      ])
    )
  ]));
  statements.push(metadataExport);
  statements.push(t.exportDefaultDeclaration(t.functionDeclaration(
    t.identifier('GeneratedPage'),
    [],
    t.blockStatement([t.returnStatement(provider)])
  )));

  return generate(t.program(statements)).code + '\n';
}
