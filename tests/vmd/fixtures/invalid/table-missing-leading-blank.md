---
title: Missing table leading blank
created_at: 2026-04-08
last_updated_at: 2026-04-08
---

# Missing table leading blank

This paragraph is immediately followed by a table without the required blank
line between the two blocks.
| A | B |
| --- | --- |
| 1 | 2 |

The table has a blank line after it, so only the missing leading blank should
be reported.
