---
base: 0bd8c27
---

# In the workshop, an entry gives its reason before its evidence

An entry's page in the workshop draws its anchors first, each with its quote and the code it found,
and the reason under all of them. A decision with three anchors puts a screen of code between its
title and its Because. Claude noticed it while setting the type for reading, and Jeff said it "has
been bugging me for a while".

## Decision: The reason comes right under the title, then the verdict, then the anchors
- where: `ui/src/renderers/phoropter.tsx`
- quote: `{items(item, "anchor").map((a, i) => <ItemView key={i} name="anchor" item={a} />)}`
- where: `premises.md`
- quote: `That's why the Because matters more than the Decision line above it.`

**Because (Claude, then Jeff: "emphatically, yes!"):** the premises say the reason is the part that
can't be recovered later, and the page made it the hardest part to reach. No plan chose the order:
the page follows the file, where the list of anchors comes before the prose because that's easy to
write and to parse. Reading is a different job. The evidence is what you check a reason against, so
it follows it. A guess's verdict, and the links to what answered it, stay with the guess. Nothing is
hidden or folded.

## Decline: Folding the code until it's asked for
- where: `ui/src/renderers/phoropter.tsx`

**Because (Claude, not asked):** with the reason first, the code is no longer in the way, and the
drift it shows is worth seeing without asking. Folding can follow if the pages still feel long.

## Decline: The same order on the record's own pages, in this plan
- where: `ui/CLAUDE.md`
- quote: `` **Stay in `ui/`.** The Go code (`main.go`, `internal/`) is someone else's work. ``

**Because (Claude, not asked):** the record at `/` draws anchors first too, but in Go, and this
branch is only the client. Microdata doesn't depend on order, so either can change without the other.

## Guess: The reason alone is usually enough to go on
**Disproved if:** Jeff, reading plans in the workshop, keeps scrolling past the reason to the code
before he can follow it.
