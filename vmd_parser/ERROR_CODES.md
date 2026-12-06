# VMD error-code coverage

Error numbers retain their existing values. Coverage comes from
`error_coverage.test.ts`, `remark_compiler.test.ts`, `complex_fixtures.test.ts`,
and the complete syntax fixture. "Synthetic AST" means a malformed tree is constructed directly to
exercise validation that the directive parser cannot naturally produce.

## Markdown errors

| Code | Current meaning and coverage |
| --- | --- |
| E3000 | Wrapper for unexpected parser/compiler failures. Still used by `compileWithRemark`. |
| E3001 | Closed-grammar violations: raw HTML, unknown directives, invalid thumbnail attributes. Covered. |
| E3002 | Not applicable: nested code fences have no special VMD state; CommonMark defines fence behavior. |
| E3003 | Unsafe math content. Covered with a real math input. |
| E3004 | Not applicable: output no longer reparses HTML to find empty tags. Empty callouts use E4014. |
| E3005 | Not applicable: the old custom single-backtick block construct no longer exists. |
| E3006 | Invalid parent/child relation, such as Post inside a callout or Left/Right outside Post. Covered. |
| E3007 | Unclosed inline backtick delimiter. Covered with a real invalid document; escaped backticks remain valid. |
| E3008 | Unclosed backtick or tilde code fence. Covered with a real invalid document and closed-fence controls. |

## Post and callout errors

| Code | Current meaning and coverage |
| --- | --- |
| E4000 | Post does not contain exactly Left followed by Right. Covered. |
| E4001 | Right contains non-image content, including a thumbnail instead of a standard image. Covered. |
| E4002 | Right contains no image. Covered. |
| E4003 | A Right image has no alt text. Covered. |
| E4004 | Superseded by E3001: unknown directives/attributes are rejected during normalization. |
| E4005 | Not applicable: directive structure, not exact whitespace between JSX tags, defines Post syntax. |
| E4006 | Superseded by the closed grammar: unknown tags use E3001; known disallowed containers use E4009. |
| E4007 | Not applicable: directive content is not validated using the old exact blank-line rules. |
| E4008 | Fenced code in Left. Covered. |
| E4009 | Disallowed container in Left, including callouts and thumbnails. Covered for both cases. |
| E4010 | Block math in Left. Covered. |
| E4011 | Regular image in Left. Covered. |
| E4012 | Blockquote in Left. Covered. |
| E4013 | Not applicable: duplicate old whitespace-format check no longer exists. |
| E4014 | Empty callout. Covered. |
| E4015 | Table anywhere inside a callout, including nested containers. Covered with unit and long invalid fixtures. |
| E4016 | Fenced code inside a callout; inline code remains valid. Covered. |
| E4017 | Block math inside a callout; inline math remains valid. Covered. |
| E4018 | Ordinary image or image reference inside a callout; `:thumb` remains the only image exception. Covered for direct and nested/reference inputs. Post inside a callout continues to use E3006. |

## Table errors

| Code | Current meaning and coverage |
| --- | --- |
| E4100 | Structurally malformed table. Covered with a synthetic AST. |
| E4101 | Raw block element in a table. Covered with a synthetic AST; normal raw HTML is rejected earlier with E3001. |
| E4102 | Regular image, image reference, or thumbnail in either a native table or grid. Covered with real inputs. |
| E4103 | List in a table. Covered with a synthetic AST. |
| E4104 | Blockquote in a table. Covered with a synthetic AST. |
| E4105 | Block code in a table. Covered with a synthetic AST; inline code remains valid. |
| E4106 | Block math in a table. Covered with a synthetic AST; inline math remains valid. |
| E4108 | Missing required blank line before/after a table or between grid fences and table content. Covered with real invalid documents. |

Codes marked "not applicable" describe constructs removed by the single
grammar, not missing tests. They are intentionally not renumbered or reused
for unrelated failures.
