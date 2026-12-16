# VMD compiler and grammar

VMD has one input grammar: **CommonMark + GFM + math + a closed set of
Markdown directives**. HTML and JSX are not VMD input syntax. The same grammar
is used by site compilation and search extraction.

## Content repository layout

The content repository has one `v0plex.yaml`. It controls category order,
article order, category display names, real source paths, and each article's
small tag labels:

```yaml
categories:
  manuals:
    name: "Operations Manual"
    path: "content/manuals"
    articles:
      - path: "getting-started/overview.md"
        tags: ["Getting started", "Overview"]
      - path: "getting-started/installation.md"
        tags: ["Getting started", "Installation"]
```

No language directories, numeric-prefix sorting, frontmatter tags, or implicit
filesystem article ordering are used. Each category owns a complete article
tree, and different articles in that category may have different tags.

## Pipeline

```text
Markdown and directives
  → Remark/mdast
  → Normalize + semantic validation
  → Canonical VMD IR (version 1)
  → React markup | search text
```

`vmd_ir.ts` defines the versioned IR and all semantic checks. Nodes retain
source positions. Standard Markdown remains typed mdast; VMD constructs become
`vmdCallout`, `vmdTable`, `vmdFigure`, `vmdPost`, and `vmdPostSection`.
Unknown directives and raw HTML are errors.

## Grammar

### Callouts

A callout has a required kind, an optional label used as its title, and a
Markdown body. Attributes are not an alternative title syntax.

```md
:::info[Optional title]
Markdown **content**.
:::

:::warning[Warning title]
Warning content.
:::

:::success
Success content with the default title.
:::
```

Callout bodies may contain paragraphs, lists, blockquotes, other callouts,
inline code, inline math, and `:thumb` small images. The following constructs
are forbidden recursively, including inside lists, quotes, and nested callouts:

- tables (E4015);
- fenced code blocks (E4016);
- block-level math (E4017);
- ordinary Markdown images and image references (E4018);
- `post`, `left`, and `right` containers (E3006).

Only `:thumb` is the image exception. Inline code and inline math remain valid.

### Tables

Tables use native GFM only. No directive wrapper or type marker is needed:

```md
| Plain | Aligned |
| --- | ---: |
| `Tablevmd` | `Tablegridvmd` |
```

When every separator is plain `---`, the table uses Carbon `Tablevmd` with
pagination. If any separator contains an alignment marker (`:---`, `---:`, or
`:--:`), the table uses the simple native `Tablegridvmd` and applies the
corresponding `align` styles. Row count does not affect this choice.

A table must have one blank line before and after it. Missing blank lines are
reported as E4108.

### Mermaid diagrams

A fenced code block whose language is `mermaid` selects the interactive Mermaid
backend instead of the ordinary code highlighter:

````md
```mermaid
graph LR
  A[Start] --> B[Offline render]
```
````

The browser renders SVG with the local Mermaid bundle. The toolbar supports
image-style zoom, copying the original Mermaid code, downloading the rendered
SVG, and downloading a PNG with the current light or dark background. Mermaid source remains
available to the search backend. Callout restrictions are unchanged:
Mermaid fences are code blocks and are therefore forbidden inside callouts.

### Thumbnails

Standard images use Markdown. The small-image feature uses `thumb` with
non-empty `src` and `alt`, plus an optional `title`:

```md
Before :thumb{src="thumb.png" alt="Description" title="Title"} after.
```

### Post layout

`post` contains exactly one `left` followed by one `right`. Left contains the
text layout; right contains Markdown images with alt text.

```md
::::post
:::left
Left-side paragraph with **bold**, `code`, and $x + 1$.
:::
:::right
![Image alt](image.png)
:::
::::
```

Nested containers require a longer outer fence than their children. Sibling
sections at the same level use the same fence length.

### Code delimiter pairing

Inline backticks and fenced code delimiters must be closed. Unclosed inline
code is E3007; an unclosed backtick or tilde fence is E3008. Escaped literal
backticks remain valid, and Post must always contain both Left and Right.

### Blockquotes, footnotes, and reference links

Standard Markdown blockquotes are supported, including `> fffff`, lazy
continuation, nested quotes, lists, code, and math. Full `[text][id]`,
collapsed `[id][]`, shortcut `[id]`, and `![alt][image]` references are
resolved across the whole document. Definitions may appear before or after use
and inside containers; the first duplicate definition wins. Following
CommonMark, text without a matching definition remains plain text.

GitHub-style footnotes use `[^label]` references and `[^label]: Note text`
definitions. References are numbered in reading order and jump to the footnote
list at the end of the article. Every footnote has a backlink; repeated
references receive separate backlinks. Named labels, multiline definitions,
reference links inside notes, and duplicate labels are supported.

### Breaks

Use standard Markdown hard breaks (two trailing spaces or a backslash at the
end of a line). There is no separate HTML break syntax.

## Implementation modules

Parser-only modules:

- `remark_compiler.ts`: single directive parser and React markup backend.
- `vmd_ir.ts`: canonical IR, normalization, and semantic validation.
- `remark_document.ts`: shared IR visitor for search text extraction.
- `frontmatter.ts`: shared `gray-matter` frontmatter parsing.
- `errors.ts`: parser diagnostics and error codes.
- `types.ts`: shared parser data types and the web-host service interface.

Web generation lives separately in `../gen_web_util/` and depends on the parser, never the reverse:

- `main.ts` and `vmd_util.ts`: generation CLI and build orchestration.
- `content-config.ts`: YAML schema for ordered categories, articles, and tags.
- `content-sync.ts`: remote clone or local-path synchronization only.
- `assets.ts`: image hashing/copying and generated code files.
- `metadata.ts`: dates and authors.
- `site-data.ts`: navigation JSON and category/article/tag data.
- `page_generator.ts`: Babel AST → Next.js Server Component + metadata.
- `../tests/vmd/fixtures/all-syntax.md`: executable reference for every supported feature.

Code and inline-code nodes are opaque. Tag-like, directive-like, or image-like
text inside code is never parsed as VMD or rewritten as an asset.

## Complete syntax fixture

[`all-syntax.md`](../tests/vmd/fixtures/all-syntax.md) is the canonical VMD
syntax example and conformance fixture. It includes frontmatter, all supported
components, code/math edge cases, native and grid tables, post layout, links,
images, lists, breaks, and mixed content. The same file is
executed against the compiler and search extractor.

## Complex fixtures

`tests/vmd/fixtures/valid/` contains long technical, research, and deeply nested documents.
`tests/vmd/fixtures/invalid/` contains realistic documents with valid content before and
after a targeted failure. `complex_fixtures.test.ts` runs every valid document
through compilation and search; invalid documents assert error codes plus exact
file, line, and column.

## Error coverage

[`ERROR_CODES.md`](./ERROR_CODES.md) maps every existing E3xxx/E4xxx value to
its current validation behavior and test coverage, including thumbnail and
mixed-feature cases. Codes made irrelevant by the directive grammar are marked
not applicable rather than silently reused.

## Tests

```sh
pnpm test:vmd
pnpm exec tsc --noEmit
```
