---
title: Invalid Post left code
created_at: 2026-04-01
last_updated_at: 2026-04-01
---

# Invalid Post left code

This document starts with valid content so the error location must account for
both frontmatter and preceding blocks.

:::info[Valid preface]
A valid callout contains **bold**, `code`, and $x^2$.
:::

| Valid | Table |
| --- | --- |
| `code` | $x+y$ |

A thumbnail is also valid outside Post Left:
:thumb{src="../assets/example.svg" alt="Valid thumbnail"}

::::post
:::left

The left side begins with a valid paragraph and **bold text**.

```ts
const thisCodeBlockIsNotAllowed = true
```

:::
:::right

![Valid right image](../assets/example.svg)

:::
::::

:::success[Unreachable]
This trailing block must not hide the earlier Post error.
:::
