---
title: Invalid table image
created_at: 2026-04-04
last_updated_at: 2026-04-04
---

# Invalid table image

Images and thumbnails are valid in ordinary paragraphs but not in tables.

A valid image precedes the table:

![Valid paragraph image](../assets/example.svg)

A valid thumbnail also precedes the table:
:thumb{src="../assets/example.svg" alt="Valid paragraph thumbnail"}

| Column | Allowed content |
| --- | --- |
| `inline code` | Valid |
| $x^2$ | Valid inline math |
| ![Table image](../assets/example.svg) | Invalid image cell |

## Additional content

The invalid cell is deliberately near the end of a longer document to verify
that its source position points to the image rather than the table opening.
