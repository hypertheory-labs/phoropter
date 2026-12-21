---
at: 2594f23
---

# The workshop is where the record gets made, beside it at `/s/`

**View (Claude, from serge, phoropter-ui's last take of what it was for, and the code that came home; taken at Jeff's ask, as the first of the six views serge brought here; not yet read by Jeff):**
phoropter is the record, and the workshop at `/s/` is where the record gets made, by the
same binary, in the same repository, at the same address. The line between them is the
point, and it was always the line, not the repository: the record never links into `/s/`,
the workshop reads the record only as any client does, and a built site never contains it.
The work is five kinds, a face for each: a session (a lens heading somewhere), drafting (the
draft that answers it), tending views, sorting questions, and exploring when there's none.
In a session the lens is the ground, what you're shaping; what you weigh (the record, code)
is raised over it. When a draft is up, it takes the ground. A session ends one of three
ways: a plan, when the code changes or use answers a guess; a view taken or retaken, when
understanding does; or nothing, the lens let go. Whatever it ends in is grounded only when
something is manifest in the code, a guide, or the use the record quotes. The workshop's own
things may point at what isn't grounded, because they go; what lasts may not. Coming home
changed what it is, not what it does: it's phoropter's own app now, held to phoropter's
premises, and a developer who runs `phoropter` gets both.

Read this when deciding whether something belongs to the record or the workshop, when a
face or the panels change, or when a session ends and nobody can say what it produced.

How sure we are: the shape is phoropter-ui's, from days of use there, and its last take says
how each part was earned. Here it's an afternoon old: Jeff used `/s/` on phoropter's own
record and on a fake draft, and the notes it wrote were byte for byte the format. Whether
anything was lost in the move is what the next week of use says.

Evidence wanted: a session begun and ended in `/s/` on a repository that isn't phoropter
(help-desk or software-center), saying which of the three ways it ended. A face Jeff stops
using, or wants.

What it's for: the view the workshop is held to first, here. Jeff's dream for it, quoted in
phoropter-ui's last take, is that it becomes where a developer works, not only where the
record gets made; if that holds, this view is where it's said.

- `` plans/2026-12-21-serge.md › Barathea's premise is reworded: the workshop is beside the record, behind `/s/` ``
    The line, as a premise.
- `premises.md`
    quote: `` **Phoropter is the record; the workshop is beside it, at `/s/`.** ``
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/what-the-app-is-for.md`
    Its last take there: how each part was earned, the three endings, and Jeff's dream.
- `ui/src/app/modes.tsx`
    quote: `export type Work = "drafting" | "session" | "tending" | "sorting" | "exploring";`
    The five kinds of work, in code.
- `ui/src/renderers/session.tsx`
    quote: `export type Face = "session" | "views" | "questions" | "draft";`
- `ui/src/lens/resolve.ts`
    quote: `export function useResolution(site: string, refs: string[]): Map<string, Resolved> {`
    Research through the record: a lens's references found by walking the record's lists,
    never an address built from them.
- `snapshots/workshop-writes.md`
    What the workshop may write, and how the line is held on one origin.
- `snapshots/lenses.md`
- `snapshots/keyboard.md`
- `snapshots/seeing-code.md`
