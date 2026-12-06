# VMD tests

Run all VMD tests from the repository root:

```sh
pnpm test:vmd
```

The test files live beside this README; compiler implementation stays in
`vmd_parser/`.

## Fixtures

- `fixtures/all-syntax.md`: canonical executable example for every VMD feature.
- `fixtures/valid/`: long multi-feature documents used for compile, search,
  download, and download-to-compile round trips.
- `fixtures/invalid/`: realistic invalid documents with expected error codes
  and source positions.
- `fixtures/assets/`: local image assets used by the fixtures.

Content repository ordering and category/article/tag mappings are tested
separately in `content-config.test.ts` using `v0plex.yaml` examples.
