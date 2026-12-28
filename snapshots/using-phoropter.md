---
at: 7b0ae2a
---

# "Using phoropter" is phoropter's published guide, kept up as a partnership: a plan is read as written, and the rest changes under every repository unrecorded

**View (Claude, retaken in samite, from the guide's eleven commits since the last take; before that when buckram moved the guide into `published/`):**
"Using phoropter" is `published/guide.md`, phoropter's own: phoropter is its only
producer, so phoropter publishes it, and the reasons for each rule stay beside the rule.
The binary carries a copy, and every site serves the one from whichever binary built it,
at `guide/`, beside "What phoropter is" at `about/`, so every repository follows the last
version that built its site. What it promises a repository is narrow, and it has held: a
plan written to it is read as written, never rewritten or flagged, and a change to the
format is a phoropter plan that changes the guide in the same work. Everything around the
plan has changed under repositories, mostly by addition (citing, starting a session with
`hello`, housekeeping, deferrals, docs grounded passage by passage), and now with two
withdrawals: notes on a landed plan (barathea), and walkthroughs, added by drill and
retired by kasuri the next day. Nowhere records which version a repository followed. It's
a pattern, handed to every repository with "use this", whose consumers have never been
asked. Phoropter, mock-control, software-center, help-desk and phoropter-ui all follow it;
none has adopted it, which `phoropter adopt` would let one do.

It's a partnership, not a published language (Jeff, 2026-12-21): one producer and a few
readers it can talk to, kept up by the publisher. So it has no entry in the org
repository; that waits until a document can't be kept up as a partnership.

Read this when changing what the guide asks of a repository (is it an addition, or a
withdrawal?), when a repository adopts it or asks which version it's on, or when deciding
whether it has outgrown being a partnership.

How sure we are: the commits are counted, 44 in all. "Almost all by addition" comes from
reading the entries' titles and the withdrawals that their plans name; a quieter
withdrawal, a sentence that stopped being true without a plan saying so, would not show up
that way. Whether any repository lost something when barathea withdrew notes on landed
plans wasn't checked. Walkthroughs lived one day, and only software-center had one besides
phoropter; kasuri moved it into a doc itself, so the second withdrawal cost no repository
anything, but only because the fixtures are ours.

Evidence wanted: a repository broken by a guide change, or one that says which version it
follows. The first adopter, and its view of its copy, quoting the clauses it relies on.

What it's for: it's the publisher's facing view of the guide, the first one anywhere, and
its page is the guide's `published/` page's "views facing it". An adopter's view of its
copy is the other half.

- `published/guide.md › Working with plans › Older plans`
    The one compatibility promise, in its own words: plans from before a rule existed
    are shown as they are, not rewritten or flagged.
- `` plans/2026-10-30-twill.md › The guide is markdown in the repository, `guide.md`, rendered into every site at `guide/` ``
    Where its being published began: one document, every site.
- `` plans/2026-12-21-buckram.md › The guide moves to `published/guide.md`, in a commit with nothing else in it ``
    Published in name, by its only producer.
- `main.go`
    quote: `//go:embed published/guide.md`
    The version follows the binary. Against: no repository records which binary
    built its site, so none can say which guide it follows.
- `internal/site/render.go`
    quote: `It describes the tool, so it’s the same on every site phoropter generates.`
    The page says the version it's from, the one fact a consumer could record today.
- `plans/2026-10-31-organza.md › A note on a landed plan says the plan matters to something now`
    A promise the guide made.
- `plans/2026-12-18-barathea.md › Notes on a landed plan go too, and the guide says to use a lens in their place`
    And withdrew. Against: the one withdrawal. A repository with notes on landed plans
    would have lost them from its pages on the next build, and nothing would have told
    it.
- `plans/2026-12-18-barathea.md › The draft and its notes stay phoropter's`
    The narrowest promise about `drafts/`: phoropter reads two files and leaves the rest.
- `` plans/2026-10-31-loden.md › There is one draft, `plan.draft.md`, at the repository's root ``
    Unchanged since it was made.
- `plans/2026-12-11-kersey.md › The guide says what happens when a name isn't unique, and CLAUDE.md says to check`
    A rule added after a mistake, with what happens to plans that broke it before:
    they keep working.
- `plans/2026-11-01-poplin.md › The guide's anchors start with what you do, not the grammar`
    A rewrite of how it teaches, with the grammar unchanged.
- `plans/2026-12-14-sarsenet.md › Write the as-built when the work lands`
    A practice added, not a format change.
- `plans/2026-12-11-tabby.md › The guide gets a section on snapshots, and says to start a change from one`
    The largest addition: views, which every later section leans on.
- `plans/2026-12-13-ottoman.md › The guide says how a view graduates`
    Guides added, as product for us.
- `plans/2026-12-13-gauze.md › The guide gets a section on publishing the site`
- `plans/2026-12-20-mohair.md › The guide says a view's source takes balanced parentheses`
    A loosening: what was accepted before is still accepted.
- `plans/2026-12-20-bombazine.md › The guide gets a section on publishing and adopting documents, after Guides`
    It now says what it is itself: a pattern, published, with no record of who adopted it.
- `published/guide.md › Working with plans › Where these rules came from`
    Its own lineage, cited at the end: aide's format plans, the annotating agreement.
- `plans/2026-12-26-drill.md`
    Walkthroughs added, the day before they went.
- `plans/2026-12-27-kasuri.md`
    And withdrew: walkthroughs retire, and the guide's Walkthroughs and Guides become Docs.
    Against: the second withdrawal, a day after its addition.
- `plans/2026-12-26-vicuna.md`
    Starting a session and housekeeping, added.
- `plans/2026-12-27-dornick.md`
    "What phoropter is" is served beside it on every site.
