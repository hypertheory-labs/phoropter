---
head: e3e94d6
---

# As built: phoropter's own site, on GitHub Pages

`.github/workflows/site.yml` builds and deploys the site on push to main. Its steps were
run in a fresh clone with a clean `PATH` and an empty cache, the way a runner starts: 238
pages, every symbol page with its code, none "not in the index". The workflow itself
hasn't run on GitHub yet. Pages has to be turned on in the repository's settings, with
GitHub Actions as the source.

## Changed: Go is the latest stable, not `go.mod`'s
- where: `` plans/2026-12-13-crinoline.md › Go comes from `go.mod` ``

**Because (Claude, not asked):** scip-go v0.2.10 needs Go 1.26, and `go.mod` says 1.25.
Locally, Go fetched the newer toolchain itself. A runner whose Go came from
`setup-go` may not, so the workflow asks for the latest stable, and its comment says
why.

## Chose: A new deploy cancels one in progress
- where: `.github/workflows/site.yml`
- quote: `cancel-in-progress: true`

**Because (Claude, not asked):** the site is the plans at main, so only the newest build
matters.

## Answered: A stranger can say what phoropter is, and where they'd start, from the published home page
**Verdict:** not tested. The site isn't up until Jeff turns Pages on and pushes.
