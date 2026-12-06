---
title: Blockquotes and reference links fixture
created_at: 2026-03-15
last_updated_at: 2026-03-15
---

# Blockquotes and reference links fixture

## Basic blockquotes

> fffff

> A longer quotation begins on this line and continues with **bold text**,
> `inline code`, and the formula $a^2+b^2=c^2$.
>
> The quotation has a second paragraph with a [reference link][quote-link].

> This paragraph starts with a quote marker,
and this lazy continuation line is still part of the quoted paragraph.

## Nested and rich blockquotes

> Outer quotation text.
>
> > Nested quotation with *emphasis* and $x+y$.
>
> Outer quotation resumes with a thumbnail
> :thumb{src="../assets/example.svg" alt="Quoted thumbnail"}.

> Quoted list:
>
> - First item with `code`.
> - Second item with **bold**.
>
> ```ts
> const quotedCode = true
> ```

## Reference forms

[Full reference][docs], [collapsed reference][], and [shortcut reference].

[Case-insensitive reference][DOCS] uses the same definition with different
label casing. A forward reference to [a later definition][later] is also valid.

[collapsed reference]: https://example.com/collapsed "Collapsed title"
[shortcut reference]: https://example.com/shortcut
[docs]: https://example.com/docs "Documentation title"
[later]: https://example.com/later
[quote-link]: https://example.com/quote

## Definitions inside containers

:::info[Container definition]
The definition for [inside-container] appears in this callout:

[inside-container]: https://example.com/container "Container definition"
:::

The [inside-container] reference is used again outside the callout, proving
that definitions are collected across the whole document.

## Duplicate and image references

[duplicate] must resolve to the first definition rather than the second.

![Reference image][logo]

[duplicate]: https://example.com/first "First definition"
[duplicate]: https://example.com/second "Second definition"
[logo]: ../assets/example.svg "Reference logo"

## Table after references

| Reference | Meaning |
| --- | --- |
| `[label][id]` | Full form |
| `[id][]` | Collapsed form |
| `[id]` | Shortcut form |

The table has blank lines before and after it, as required by E4108.
