---
head: 15247d1
---

# As built: a file named like a page phoropter already writes gets an address of its own

It went as planned. `addressReserved` checks the first segment, and `placeFor` sends a
file or symbol address that fails it under `not-a-path/`, the same as one that fails
`pathSafe`. The new test builds a site to disk with a root `index.html`, a
`docs/index.html` and a root file named `not-a-path`. Without the fix it fails with the
issue's own error, `mkdir …/files/index.html: not a directory`.

## Answered: phoropter-ui builds with its anchor at index.html
- where: `internal/site/site.go`
- quote: `if !pathSafe(t.File) || addressReserved(t.File) {`

**Answer (Claude):** held. `phoropter build` in phoropter-ui at 8e5dee9, boucle's latest
commit, wrote 64 pages. boucle's page links the entry's anchor to
`files/not-a-path/index-html/`. That's one repository at one commit. No other repository
here has a root `index.html` anchored.
