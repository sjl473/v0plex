---
title: Invalid nested Post
created_at: 2026-04-05
last_updated_at: 2026-04-05
---

# Invalid nested Post

A callout may contain tables, images, and other callouts, but it may not contain
a Post layout.

:::::info[Outer callout]
The opening text is valid and includes **bold**, `code`, and $x^2$.

::::post
:::left
The nested Post is structurally complete but illegal inside the callout.
:::
:::right
![Nested Post image](../assets/example.svg)
:::
::::

The outer callout continues after the illegal child.
:::::

:::success[Trailing block]
This trailing block is valid but must not suppress E3006.
:::
