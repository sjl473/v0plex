---
title: Invalid thumbnail attributes
created_at: 2026-04-07
last_updated_at: 2026-04-07
---

# Invalid thumbnail attributes

A valid thumbnail appears first:

:thumb{src="../assets/example.svg" alt="Valid thumbnail"}

The next paragraph mixes **bold**, `code`, and an invalid thumbnail with a
missing alt attribute: :thumb{src="../assets/example.svg"}

:::info[Trailing note]
This callout must not cause the missing attribute to be overlooked.
:::
