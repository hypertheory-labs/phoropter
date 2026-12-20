---
base: d651335
---

# An anchor with no quote follows its file when git saw it renamed

software-center's plan lawn moved `titles.md` and `intent.md` from `.norn/published/` to
`published/` with `git mv`, nothing changed, and guessed that their new published pages
would list what they rest on. They list nothing. The entries about them, denim's "Our
half is `.norn/published/titles.md`" among them, anchor at the old paths with no quote.
Phoropter follows a moved file only by tracing a quote's lines (jersey), and an anchor
written `where (new):` isn't resolved at all. git recorded both moves as exact renames, so
the fact that joins them up is there to read. Publishing makes moves like this ordinary:
a document moves into `published/`, and adopting will move copies. Each one would cut a
document off from its reasons.

## Decision: An unquoted file anchor whose file is gone follows the renames git detected
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/traceGone().``

**Because (lawn's disproved guess, then Claude):** when a file anchor has no quote and its
file isn't at the generated commit, phoropter follows git's renames from the anchor's
earliest commit to the generated one, one commit at a time, so a file renamed twice is
followed to its last name. If the file is there under its new name, the generated view
gets a `moved` trace to it: the whole file, or for an anchor with a heading path, that
section in the new file. The view's status stays `no-file`, as jersey's traces leave a
status alone. The trace says where it is now. A rename git didn't detect (a file moved
and much changed in the same commit) isn't followed. A quote would have found it, and
that's what quotes are for.

## Decision: An anchor written `where (new):` follows its file too
- where: `internal/site/site.go`
- quote: `ra.Note = "made by the work, so there is nothing to resolve"`

**Because (Claude, from denim's anchors):** a new anchor names a file the work makes, so
phoropter doesn't resolve it at the plan's commits. But at the generated commit, its file
can be gone just the same. When it is, and git saw it renamed, the anchor gets one view,
at the generated commit, with the same `moved` trace. Otherwise nothing changes: a new
anchor whose file is still there is shown as before.

## Decision: What asks "what's anchored at this file?" finds a followed anchor
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/movedTo().``

**Because (Claude, not asked):** a guide's and a published thing's "What it rests on", and
`phoropter affected <file>`, already count an anchor whose quote was traced into the file
(tussore, then mull). A followed rename is the same kind of fact, so they count it the
same way, through the trace.

## Guess: software-center's published pages list what they rest on, with nothing changed there
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/traceGone().``

**Disproved if:** built with this, software-center's page for `published/titles.md` still
doesn't list denim's "Our half is `.norn/published/titles.md`" under what it rests on, or
`phoropter affected published/titles.md` there finds nothing.
