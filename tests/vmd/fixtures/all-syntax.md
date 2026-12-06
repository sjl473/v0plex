---
title: VMD complete syntax example
created_at: 2026-01-01
last_updated_at: 2026-01-01
---

# VMD complete syntax example

This is the executable reference for the single VMD grammar. Every construct
in this file is exercised by compiler and search tests.

## Headings and paragraphs

### Heading level 3

#### Heading level 4

##### Heading level 5

###### Heading level 6

Plain text with Unicode: Ελληνικά, 한국어, emoji 🚀.
Entities such as &lt; and &amp; are decoded and emitted safely.
Literal braces: {example} and {count: 42}.
Escaped markers: \*not italic\* and \`not code\`.

## Inline formatting

**Bold**, *italic*, ***bold italic***, ~~strikethrough~~, and `inline code`.

Formatting can contain [a link](https://example.com "Example title") and math
such as $E = mc^2$.

## Code

Inline code keeps marker-like text unchanged: `**not bold **`, `<info>`, and
`![not an image](not-an-image.png)`.

```ts
interface Example {
  answer: number
}

export const example: Example = { answer: 42 }
```

```md
<info>This is code, not a callout.</info>
:::warning
This is also code, not a directive.
:::
<br>
![not an image](not-an-image.png)
```

## Mermaid

```mermaid
graph LR
  A[Start] --> B[Offline render]
```

## Mathematics

Inline mathematics: $\int_0^1 x^2\,dx = \frac{1}{3}$.

$$
\mathbf{A} =
\begin{bmatrix}
a & b \\
c & d
\end{bmatrix}
$$

## Links and images

[Inline link](https://example.com/docs) and [reference link][docs].

![Standard image](./assets/example.svg "Standard image title")

![Reference image][example-image]

[docs]: https://example.com/reference "Reference documentation"
[example-image]: ./assets/example.svg "Reference image title"

## Thumbnail

A thumbnail uses the single inline figure form:
:thumb{src="./assets/example.svg" alt="Thumbnail" title="Thumbnail title"}

## Lists

- Unordered item with **bold**
- Unordered item with `code`
  - Nested item
- Unordered item with $x + y$

1. First ordered item
2. Second ordered item
3. Third ordered item

## Blockquotes

> A blockquote with **bold**, `code`, and $x^2$.
>
> A second paragraph.

## Breaks

A standard hard break is produced by two trailing spaces:  
this text follows the break.

## Callouts

:::info[Information title]
An information callout with **bold**, `code`, and $x^2$.
:::

:::warning[Warning title]
A warning callout.
:::

:::success
A success callout using its default title.
:::

## Standard GFM table

| Feature | Value |
| --- | --- |
| Native GFM table | Supported |

## Aligned table

| Name | Inline code | Math |
| :--- | :---: | ---: |
| Aligned table | `a\|b` | $x^2$ |


## Post

::::post
:::left

The left side contains **bold**, *italic*, `inline code`, and $x + 1$.

:::
:::right

![Post image one](./assets/example.svg)

![Post image two](./assets/example.svg)

:::
::::

## Mixed syntax

:::info[Mixed syntax]
A callout supports inline `code` and inline math $x^2$; ordinary images remain
outside.
:::

![Mixed syntax image](./assets/example.svg)

## Feature composition

**Bold text mixed with a thumbnail :thumb{src="./assets/example.svg" alt="Bold thumbnail"}.**

[A linked thumbnail :thumb{src="./assets/example.svg" alt="Linked thumbnail"}](https://example.com)

::::info[Callout with thumbnail]
A callout can mix a thumbnail :thumb{src="./assets/example.svg" alt="Callout thumbnail"},
inline math $a + b$, and `inline code`. The aligned table remains at root level.
::::

| Feature | Value |
| :--- | ---: |
| Root-level grid | `code` and $x^2$ |
