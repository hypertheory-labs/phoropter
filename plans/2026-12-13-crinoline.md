---
base: b94c8b7
---

# Phoropter's own site, on GitHub Pages

Gauze put publishing in the guide. This is phoropter's own: a workflow that builds the
site on every push to main and deploys it to GitHub Pages, so the project's front door
is its own plans (`shelf/pages.md`, now gone: "the best demo phoropter has, since the
product is the site").

## Decision: The workflow builds with the phoropter at that commit
- where (new): `.github/workflows/site.yml`

**Because (Claude, not asked):** `go install .` from the checkout, not `@latest`. The site
of a commit should be built by that commit's phoropter, and it skips the proxy lag that
gave the Windows trial a stale binary.

## Decision: It installs the Go indexer, so HEAD's symbols have code
- where (new): `.github/workflows/site.yml`

**Because (Claude, not asked):** all 26 of phoropter's symbol anchors are Go, its plans'
indexes are already committed, and the Go indexer is public: two `go install`s. Then the
published site matches a local build.

## Decision: Go comes from `go.mod`
- where: `go.mod`
- quote: `module github.com/hypertheory-labs/phoropter`

**Because (Claude, not asked):** the version phoropter already says it needs. One place
to change it.

## Guess: A stranger can say what phoropter is, and where they'd start, from the published home page
- where: `plans/2026-12-12-chintz.md › A stranger can say what the project is, and where they'd start, from the home page alone`

**Disproved if:** the first people Jeff shows the published site to can't say what
phoropter is, or where they'd begin.
