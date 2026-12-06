---
title: VMD nested handbook fixture
created_at: 2026-03-01
last_updated_at: 2026-03-02
---

# VMD nested handbook fixture

This document concentrates on nested directives, mixed inline content, and
long sections that alternate between prose and structured blocks.

## Nested callouts

::::info[Outer information]
The outer callout starts with **bold**, *italic*, `inline code`, and $x^2$.

:::warning[Inner warning]
The inner callout uses a shorter fence. It contains a thumbnail
:thumb{src="../assets/example.svg" alt="Inner thumbnail"} and a reference to
[the nesting guide][nesting].
:::

The outer callout continues after the inner block. This paragraph must remain
part of the outer callout rather than becoming a root paragraph.
::::

## Grid, code, and a callout

The code block and aligned table stay at document root:

```json
{
  "feature": "root-grid",
  "valid": true
}
```

| Input | Expected | Notes |
| :--- | :---: | ---: |
| `true` | **valid** | Boolean-like text |
| $x^2$ | $x \geq 0$ | Mathematical content |
| `a\|b` | `code` | Escaped table pipe |

::::success[Inline composition]
The callout contains only `inline code` and inline math $x^2$. Fenced code and
tables remain outside.
::::

## Deep post composition

::::post
:::left

The first left paragraph includes a [post layout guide](https://example.com/post-layout)
and inline math $p+q$.

The second left paragraph includes `normalizeVmdAst()`, ~~deprecated text~~,
and **current text**.

:::
:::right

![Post gallery first](../assets/example.svg)

![Post gallery second](../assets/example.svg)

:::
::::

## Long-form content

### Section A

A paragraph with a hard break after this line:  
the next line tests inline break rendering. Another sentence contains
***bold italic***, `A<B`, and an escaped pipe-like construct `a\|b`.

> A quote can span multiple paragraphs.
>
> The second paragraph has $e=mc^2$ and **strong text**.

### Section B

- First item with a [link](https://example.com/a).
- Second item with a thumbnail :thumb{src="../assets/example.svg" alt="List thumbnail"}.
- Third item with a nested list:
  - Nested item with `code`.
  - Another nested item with $x+y$.

1. Ordered item one.
2. Ordered item two with **bold**.
3. Ordered item three with `inline code`.

### Section C

| Chapter | Contents | Valid |
| --- | --- | --- |
| A | Text and math | `yes` |
| B | Lists and thumbnails | `yes` |
| C | Native table | `yes` |

:::info[Final visible block]
The final callout contains `inline code` and inline math $x+y$; the standard
image is outside the callout below.
:::

![Final handbook image](../assets/example.svg)

[nesting]: https://example.com/nesting "Nesting guide"
