---
title: Invalid Post missing alt
created_at: 2026-04-03
last_updated_at: 2026-04-03
---

# Invalid Post missing alt

Post images require alternative text. The first image is valid, while the
second intentionally omits alt text.

::::post
:::left
A valid left paragraph with `code` and $x^2$.
:::
:::right

![Valid image description](../assets/example.svg)

![](../assets/example.svg)

:::
::::

:::info[Accessibility note]
This visible note comes after the invalid image and should not affect the
reported error code or source position.
:::
