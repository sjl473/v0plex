---
title: Unclosed code fence
created_at: 2026-04-14
last_updated_at: 2026-04-14
---

# Unclosed code fence

A closed example is valid:

```md
**closed**
```

The following TypeScript fence never receives its closing delimiter:

```ts
export const missingFence = true
console.log(missingFence)
