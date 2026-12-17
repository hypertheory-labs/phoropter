---
head: c351796
---

# As built: a view's entries show where their code is now

It went as planned. `reachesHTML` adds a "reaches" list under each piece of evidence that
is an entry or a plan, and the profile defines `reaches` and widens `anchored-at`'s
description to include it. On the built sites, phoropter's seven views now carry 42
leaves between them, and software-center's how-we-work view shows each hopsack entry's
file. One of them is CLAUDE.md, where jersey says the contract rule's lines were replaced
by line 31.

Taking software-center's auth view found a bug before this was pushed. A symbol anchor
with no index at the generated commit (no Roslyn indexer on this machine) read as "not
there now", though the method is still in its file. A leaf now says "not indexed here, so
where it is now isn't known" for `no-index`, and the test checks it.

## Chose: A plan's leaves say only how many entries, not where each is now
- where: `internal/site/snapshot.go`
- quote: `n := "1 entry"`

**Because (Claude):** a plan's line is a summary, and a count is what it summarizes. A
place's own page has the lines. One consequence shows on software-center's view: hopsack's
`where (new): notes/guides/sign-in.md` is listed as a place with one entry, though the
guides moved to `guides/`. An entry's leaf would say "not there now". A plan's leaf
doesn't.

## Chose: A small style of its own, like `.pair`
- where: `internal/site/style.css`
- quote: `.reaches { margin: 0.2rem 0 0.5rem; font-size: 0.9rem; }`

**Because (Claude):** the leaves sit under the evidence the way "Explained by" does, at the
same size, as a short list.

## Answered: A view about auth in software-center gets from "auth" to the files without a grep
- where: `internal/site/snapshot.go`
- quote: `func reachesHTML(here string, it *SnapshotItem) string {`

**Answer (Claude):** not tested. Software-center has no auth view yet. The mechanism works
on the one view it has, and on phoropter's seven.
