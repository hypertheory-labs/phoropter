---
base: 2e13695
---

# Norn leaves phoropter

Jeff, after software-center lost its last trace of norn in its plan lawn: "we should also
get rid of all norn stuff in this repo, too." Here that's `.norn/`, which held copies of
the annotating and cart agreements this work descends from, norn's lock for them and its
orientation file, plus a `.gitignore` line and two bullets in CLAUDE.md. Phoropter does
what norn did for us now: bombazine's premises, publishing (percaline) and adopting
(holland). Norn stays what Jeff called it on 2026-12-13, inspiration.

## Decision: `.norn/` goes, the copies in it included
- where: `.norn/externals/.locks`
- where: `.norn/orientation.md`

**Because (Jeff, then Claude):** nothing anchors at anything in it (`phoropter affected`
finds nothing), and no code or document here names a `.norn` path: CLAUDE.md made sure of
that. A copy nothing in our record or product grounds isn't needed. The annotating
agreement is still linked from the guide where it's published, at
`JeffryGonzalez/annotations.nvim`, and what was adopted from both agreements was restated in
this repository's own words long ago.

## Decision: CLAUDE.md drops the lineage bullet and the carts, and `.gitignore` its line
- where: `CLAUDE.md`
- quote: `- **Carts are thinking, not drafting.**`
- where: `.gitignore`
- quote: `.norn/cart/`

**Because (Claude, not asked):** carts were norn's place to think, and since barathea the
workshop is whatever tool the pair works in, which phoropter leaves alone. The shelf, which
the carts bullet also described, keeps a line of its own.

## Guess: Nothing here reads `.norn/`
- where: `.norn/orientation.md`

**Disproved if:** after it's gone, `go test ./...` fails, or a page of the site changes
other than where it lists files.
