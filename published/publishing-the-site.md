# How do I publish this repository's site?

A published site is what `phoropter build --out site` writes, put on any static host. There's no
publish command, because hosting is the repository's choice. Four things are worth
knowing first:

- **It holds testimony only.** Plans, as-builts, snapshots, and the pages built from
  them. The draft exists only on the dev server, and nothing else in `drafts/` is read
  at all, so nothing in progress gets out.
- **It works under any path.** Every link is relative, so a site served at
  `https://example.dev/<repo>/`, as GitHub Pages does, needs no setting.
- **It carries a reader for its docs, at `s/`.** The workshop's client, reading only: the index as its
  home, each doc in its frame with the docs beside it, and anything else handed to the record's own
  page. It writes nothing and calls nothing; it reads the site's own pages, as anyone could. The
  record never links it, so say where it is wherever you point people at the docs
  (`https://example.dev/<repo>/s/`). `--no-reader` leaves it out; it's about 2 MB.
- **Index a plan's commits once, and commit the indexes.** Symbol anchors need an
  indexer at each plan's commits. Run `phoropter index` on a machine that has the
  indexers (`phoropter doctor` says which), and commit `.phoropter/index/`. Then a build
  anywhere answers for those commits without the indexers.
- **HEAD's symbols need the indexer where the site is built.** Without it, the site
  still builds, and each symbol's page says it's not in the index at the generated
  commit, with no code. Installing the indexers in CI fixes that. Whether it's worth it,
  for example when an indexer's repository is private and CI would need a token to
  clone it, is the repository's call.

One workflow, for GitHub Pages. Any CI does the same steps: check out with full history
(plans name old commits), install phoropter, optionally install the indexers, build,
and upload. Use each action's current version.

```yaml
name: Site
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  site:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-go@v5
        with:
          go-version: stable
      - run: go install github.com/hypertheory-labs/phoropter@latest
      # Optional: the indexers HEAD's symbols need. Without them, those pages say
      # "not in the index". For Go:
      # - run: |
      #     go install github.com/scip-code/scip-go/cmd/scip-go@latest
      #     go install github.com/hypertheory-labs/phoropter/cmd/phoropter-index-scip-go@latest
      - run: phoropter build --out site
      # Packaged here, not with actions/upload-pages-artifact: that leaves out .github/,
      # and a plan can anchor a file there.
      - run: tar --dereference --hard-dereference --directory site -cf "$RUNNER_TEMP/artifact.tar" .
      - uses: actions/upload-artifact@v4
        with:
          name: github-pages
          path: ${{ runner.temp }}/artifact.tar
          retention-days: 1
          if-no-files-found: error
      - id: deploy
        uses: actions/deploy-pages@v4
```

Turn on Pages in the repository's settings, with GitHub Actions as the source. A
repository whose plans shouldn't be public shouldn't publish them: nothing here is on by
default.
