---
base: 09eddad
---

# A file named like a page phoropter already writes gets an address of its own

Issue #15, from phoropter-ui: a plan anchored at `index.html`, the Vite app's entry page at
the repository's root, stops the site from building. The file's page goes at
`files/index.html/`, a directory, but the `files/` listing is already written as the file
`files/index.html`, so the build fails with "not a directory". The dev server keeps
serving the last good commit, and every later commit fails the same way. `phoropter check`
says nothing, because the anchor is fine. Only its page's address is wrong.

## Decision: A first segment that's `index.html` or `not-a-path` makes the address unusable
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/placeFor().``
- quote: `p = &Place{Key: key, Kind: "file", Label: t.File, Full: t.File, Href: "files/" + t.File + "/"}`
- where: `plans/2026-11-19-dupioni.md › A place whose path isn't a usable file path gets a page that says so`

**Because (Claude, not asked):** dupioni's rule is that a page's address comes from the
anchor's text only when every system can write it, and otherwise the page goes under
`not-a-path/<slug>/`, showing the text as written. This adds the one case dupioni didn't
consider: a path that can be written, but lands on a page phoropter writes itself.
Directly under `files/` and `symbols/` there are two such names. `index.html` is the
listing. `not-a-path` is the directory for the others: a root file of that name doesn't
fail the build, but its page would sit among pages that aren't its own. The comparison
ignores case, because a Mac's file system does, and dupioni wants the same pages
everywhere. Deeper down nothing collides. `a/index.html`'s page is
`files/a/index.html/`, and `files/a/` can't also be a file's page, since `a` is a
directory. So only the first segment is checked, and the many `index.html` files below the
root keep their readable addresses.

## Decline: Escaping the name instead, for example `files/_index.html/`
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/placeFor().``

**Because (Claude, not asked):** any escape is itself a name a repository could have, so
it moves the collision rather than removing it. `not-a-path/<slug>/` is the place
phoropter already has for addresses it can't use, and it's already reserved.

## Decision: The same check applies to a symbol's page address
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/placeFor().``
- quote: `href = "symbols/" + def.File + "/" + strings.Join(segments, "/") + "/"`

**Because (Claude, not asked):** a symbol defined in a root `index.html` (a script in it,
indexed someday) would collide with `symbols/index.html` the same way.

## Guess: phoropter-ui builds with its anchor at index.html
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/placeFor().``

**Disproved if:** `phoropter build` in phoropter-ui, at the commit with boucle's plan,
still fails, or the anchor's page isn't linked from boucle's entry.
