---
base: 76d5381
---

# A view's entries show where their code is now, so a topic leads to its files

Jeff's way into a defect: "there's a defect with auth, let me dig through the code, grep,
and see where in this mess the auth stuff is." A view should answer that as a tree: the
topic, the decisions under it, and the files under each decision. The snapshot page has
the first two levels. For evidence that's code, it shows the entries anchored there
(`explainedBy`), which is code to decisions. For evidence that's an entry, it links the
entry and stops, so reaching the files means opening each plan. This adds the leaves.
Phoropter resolves every entry's anchors already, to build plan pages, so this only shows
them in a second place.

Together with `affected`, which goes from a file to its decisions, a view becomes the
other direction: from a topic, through its decisions, to its files.

## Decision: Under an entry in a view's evidence, the places its anchors are now
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``
- quote: `if it.IsCode() {`

**Because (Jeff, then Claude):** for each anchor of the entry that names code (a file, a
heading path, a symbol), one line: the file or symbol, its lines at the generated commit,
linked to that place's page. It says the same things a plan's page says about that anchor
now. When the quote is gone and jersey traced it, the line says where it went and how,
in the words `affected` already uses. A `where (new)` anchor is shown where the thing it
named is now, or "not there" if it never arrived.

## Decision: A whole plan as evidence shows the files its entries are anchored at, once each
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``

**Because (Claude's fallback, Jeff agreeing):** each place once, with how many of the
plan's entries point at it. Not every anchor: a plan of twenty entries would bury the
view.

## Decision: An entry anchored at another entry or plan shows a link to it, and no further
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``

**Because (Claude's fallback, Jeff agreeing):** "one step and no further" is how a view's
page already decides what touches it, and the other entry's own page has its files.

## Decision: The leaves are `reaches` links, added to the profile, nothing renamed
- where: `internal/site/profile.go`
- quote: `` {`evidence`, `One item of a snapshot’s evidence, ``

**Because (Claude's fallback, Jeff agreeing):** phoropter-ui draws the tree from the page,
not by opening every plan. Each leaf is a link with `rel="anchored-at"`, the rel an
entry's anchor already uses for its place, inside the `evidence` item, with itemprop
`reaches`. It reads the right way round from the evidence ("this entry reaches lines
21–33 of AppHost.cs"); `leaf` was Jeff's word for the drawing, not the relation. The
profile says what it is.

## Decline: Showing the leaves on the guide's "rests on" list too

**Because (Claude, not asked):** a guide is read for how, not for where. A guide that
names a decision and wants the files can link the view. If people reach for it there,
that's a later plan.

## Guess: A view about auth in software-center gets from "auth" to the files without a grep
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``

**Disproved if:** once software-center's auth view is taken, reading its page leaves a
file that matters to auth findable only by grep, while a decision in its evidence is
anchored there.
