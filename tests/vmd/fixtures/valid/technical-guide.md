---
title: VMD technical guide fixture
created_at: 2026-01-02
last_updated_at: 2026-01-03
---

# VMD technical guide fixture

This long-form document combines ordinary technical writing with every major
layout feature. It intentionally contains paragraphs longer than one line so
soft wrapping, inline parsing, and block extraction are exercised together.

## Getting started

The rendering pipeline parses **Markdown**, *directives*, `inline code`, and
$formulae$ without treating source examples as executable markup. A sentence
may contain a [standard link](https://example.com/guide), a reference to
[the specification][spec], and a thumbnail such as
:thumb{src="../assets/example.svg" alt="Guide thumbnail"}.

> Read the source first. A blockquote may contain **strong text**, `code`, and
> an inline formula $a^2 + b^2 = c^2$.

### Implementation checklist

- Preserve source positions for diagnostics.
- Normalize directives before rendering.
- Keep code examples opaque.
  - Including `<info>` inside inline code.
  - Including `:::info` inside a fenced example.
- Run rendering and search backends against the same tree.

1. Parse frontmatter.
2. Parse the document body.
3. Normalize and validate.
4. Render each backend.

## TypeScript example

```ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string }

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error)
  return result.value
}
```

The next example is literal Markdown source. None of its directives or images
become document nodes.

```md
:::info[Literal example]
This remains code.
:::

![not an image](not-an-image.png)
```

## Mathematical notes

Euler's identity appears inline as $e^{i\pi} + 1 = 0$. A longer derivation is
shown below:

$$
\begin{aligned}
\int_0^\pi \sin(x)\,dx
  &= [-\cos(x)]_0^\pi \\
  &= -\cos(\pi) + \cos(0) \\
  &= 2.
\end{aligned}
$$

A native table can combine alignment, inline code, and inline math without a
wrapper:

| Operation | Example | Result |
| :--- | :---: | ---: |
| Addition | `a + b` | $a + b$ |
| Multiplication | `a * b` | $ab$ |
| Exponentiation | `a ** 2` | $a^2$ |

## Table and nested reference callout

Tables live at document root rather than inside a callout:

| Layer | Purpose | Inline example |
| :--- | :--- | :--- |
| Parser | Build mdast | `parseVmdSyntax()` |
| Normalizer | Produce VMD IR | `normalizeVmdAst()` |
| Backend | Emit output | `render()` |

::::info[Nested reference callout]
This callout contains text, a thumbnail
:thumb{src="../assets/example.svg" alt="Nested thumbnail"}, `inline code`, and
inline math $a+b$. Tables and fenced code remain outside the callout.
::::

:::warning[Images are not table cells]
Tables deliberately reject images and thumbnails. Use a linked thumbnail in a
paragraph instead:
[Open example :thumb{src="../assets/example.svg" alt="Linked example"}](https://example.com)
:::

## Post layout

::::post
:::left

The left side can contain a longer explanation with **bold**, *italic*,
~~strikethrough~~, `inline code`, and inline math $x + y = z$. It can also have
more than one paragraph.

This second paragraph contains a [link](https://example.com/post) and a hard
break after this line:  
the next line remains in the same paragraph.

:::
:::right

![First post image](../assets/example.svg)

![Second post image](../assets/example.svg)

:::
::::

## References and closing notes

![Reference-style guide image][guide-image]

:::success[Fixture complete]
The valid fixture reaches this callout without errors. Search should index the
visible text without retaining Markdown markup.
:::

[spec]: https://example.com/spec "VMD specification"
[guide-image]: ../assets/example.svg "Guide reference image"
