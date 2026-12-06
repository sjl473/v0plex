---
title: VMD research report fixture
created_at: 2026-02-01
last_updated_at: 2026-02-02
---

# VMD research report fixture

## Abstract

This report provides a second long valid input with different feature
combinations. It uses mathematical derivations, code, nested callouts, a
multi-image post, thumbnails, references, and several kinds of source-only
content. Its purpose is to catch assumptions made by simpler documents.

## Model definition

Let $x_0$ denote the initial state and let $f:\mathbb{R}\to\mathbb{R}$ be a
continuous function. The recurrence is

$$
x_{n+1} = f(x_n), \qquad n \geq 0.
$$

For the linear case $f(x)=ax+b$, the closed form is

$$
x_n = a^n x_0 + b\sum_{k=0}^{n-1}a^k.
$$

When $a=1$, this reduces to $x_n=x_0+nb$. Otherwise,

$$
x_n = a^n x_0 + b\frac{a^n-1}{a-1}, \qquad a\ne1.
$$

### Numerical experiment

```python
def iterate(x0: float, a: float, b: float, count: int) -> list[float]:
    values = [x0]
    for _ in range(count):
        values.append(a * values[-1] + b)
    return values

assert iterate(1.0, 2.0, 1.0, 3) == [1.0, 3.0, 7.0, 15.0]
```

The following native table includes text, inline code, and mathematical
notation, but no images:

| Parameter | Meaning | Example |
| --- | --- | --- |
| $x_0$ | Initial value | `1.0` |
| $a$ | Multiplier | `2.0` |
| $b$ | Offset | `1.0` |
| $n$ | Iterations | `3` |

## Interpretation

:::info[Linear case]
When $a=1$, every step adds the same offset. Inline math such as $x_n=x_0+nb$
can appear beside `constant_time_step` and **plain text**.
:::

The nonlinear conditions remain in a root-level aligned table:

| Condition | Interpretation | Status |
| :--- | :---: | ---: |
| $|a|<1$ | Contraction | `stable` |
| $|a|>1$ | Expansion | `unbounded` |
| $a=1$ | Arithmetic sequence | `linear` |

::::warning[Nonlinear case]
A warning may contain a thumbnail, `inline code`, and inline math such as
$|a|>1$, but not a table or fenced code. The thumbnail
:thumb{src="../assets/example.svg" alt="Model diagram"} is the allowed small-image
exception.
::::

## Multi-image analysis

::::post
:::left

The analysis begins with a paragraph containing $x_n=a^n x_0+b\sum a^k$ and a
link to the [methodology](https://example.com/methodology).

A second paragraph mixes **emphasis**, `iterate()`, and a hard break:  
this continuation belongs to the same block.

:::
:::right

![First iteration chart](../assets/example.svg)

![Second iteration chart](../assets/example.svg)

![Third iteration chart](../assets/example.svg)

:::
::::

## Supplementary material

### Ordered findings

1. The parser preserves mathematical values.
2. Code blocks remain literal input.
3. Right-side images retain their order.
4. Search content can be extracted from the same tree.

### Unordered observations

- The search backend indexes visible prose.
- Thumbnails use the same asset visitor as ordinary images.
- Reference definitions do not become visible paragraphs.

## Conclusion

:::success[Report valid]
All features in this document are legal according to the single VMD grammar.
:::

The report ends with a standard image and a reference link to [sources][sources].

![Research summary](../assets/example.svg "Research summary")

[sources]: https://example.com/sources "Research sources"
