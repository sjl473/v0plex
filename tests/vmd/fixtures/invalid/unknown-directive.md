---
title: Invalid grid content
created_at: 2026-04-06
last_updated_at: 2026-04-06
---

# Invalid grid content

A native GFM table is valid before the grid wrapper.

| Valid | Native |
| --- | --- |
| `code` | $x^2$ |

:::grid

This is not a table. It is an ordinary paragraph with **bold**, `code`, and
an inline formula $x+y$, but a grid requires exactly one GFM table.

:::

:::warning[Trailing warning]
The invalid grid above should produce E4107 before this block is rendered.
:::
