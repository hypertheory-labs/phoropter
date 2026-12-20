---
head: 530f7ef
---

# As built: an anchor with no quote follows its file when git saw it renamed

It went as planned, with the trace named for what it is.

## Changed: The trace's `how` is `renamed`, not `moved`
- where: `internal/site/trace.go`
- quote: ``return fmt.Sprintf("the file is `%s` now, renamed, at %s", t.File, linesText(t.From, t.To))``

**Because (Claude):** the plan said a `moved` trace, but `moved` already means "the quote
is in this file now", and these anchors have no quote. `renamed` says the file is there
under a new name. Everything that reads a trace (a guide's and a published page's
"What it rests on", `affected`, a view's "where it is now") takes any `how` but `removed`,
so they follow it unchanged. The profile lists `renamed` beside the others, an addition.

## Chose: `affected` says "renamed", and says nothing about a quote
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/LensLine().``

**Because (Claude):** its line for a traced anchor began "its quote isn't found there now",
which is wrong for an anchor that never had one. Found on software-center's first run.

## Chose: The guide says to move a published document in a commit of its own
- where: `guide.md › Working with plans › Published documents`
- quote: `so the change is plain to see in review and git sees a rename: an anchor with no quote`

**Because (Claude):** "one commit" was already there, for review. A rename git can see is a
second reason, and it's what keeps a document's reasons on its page.

## Answered: software-center's published pages list what they rest on, with nothing changed there
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/traceGone().``

**Answer (Claude, from software-center's site):** held. Built with this, the page for
`published/titles.md` lists denim's "Our half is `.norn/published/titles.md`" and its
as-built's entry. `published/intent.md` lists sateen's, calico's and lawn's, followed through
`.loom/` and `.norn/` to `published/`, two renames. `phoropter affected published/titles.md`
there finds both of denim's.
