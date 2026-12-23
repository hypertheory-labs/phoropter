---
base: a892c4e
---

# The trail's copy names its root's file

The housekeeping round's third item, deferred since solid-ground: the copy for an agent starts
"A trail through the record, from Session: Loose ends", naming the root without pointing at it,
so an agent handed a trail can resolve every step but the first.

## Decision: The copy's first line gives the root's file, when it has one
- where: `ui/src/app/trail.ts`
- quote: `export async function trailText(root: string, steps: Step[], address = globalThis.location?.href ?? ""): Promise<string> {`

**Because (Claude, the round's item):** a session's root is its lens, `drafts/lenses/<name>.md`,
and a draft's is `drafts/plan.draft.md`; both are files an agent opens. Gathering's root is the
record's categories, which no file holds, so its line stays as it is.

## Guess: An agent handed a trail reads its root without asking which lens
**Disproved if:** Claude, handed a trail copied from a session, has to ask which lens it was.
