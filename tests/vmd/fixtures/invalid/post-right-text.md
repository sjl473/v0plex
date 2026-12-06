---
title: Invalid Post right text
created_at: 2026-04-02
last_updated_at: 2026-04-02
---

# Invalid Post right text

The left side and first right-side image are valid. A later text paragraph is
the intended failure.

::::post
:::left

A valid left paragraph contains **bold**, *italic*, `inline code`, and $x+1$.

Another valid paragraph includes a [link](https://example.com).

:::
:::right

![Valid first image](../assets/example.svg)

Right-side plain text must fail.

:::
::::

## Trailing section

This trailing section ensures the invalid document still resembles a real
content file rather than a minimal snippet.
