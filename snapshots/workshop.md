---
at: de44e2e
---

# The workshop is where the record gets made, beside it at `/s/`

**View (Claude, retaken with mantua, when reading the docs became home's first door; with kantha, when home became three pictures; before that with gazar, when searching went back to the palette; before that with tobine, after finding and glancing moved into the trail, after bunting, with tammy, and first from serge and phoropter-ui's last take of what it was for):**
phoropter is the record, and the workshop at `/s/` is where the record gets made, by the
same binary, in the same repository, at the same address. The line between them is the
point, and it was always the line, not the repository: the record never links into `/s/`,
the workshop reads the record only as any client does, and a built site never contains it.
Since bunting it reads other repositories' published records the same way, from the browser,
and never writes to them.
The work is three kinds, each with a root: a session (a lens heading somewhere, its lens the
root), drafting (the draft that answers it, the draft the root), and exploring when there's
neither, whose root is the record's categories, Views, Plans, Questions, Lenses and Code, and
Remotes: the sites copies here were adopted from, and the bookmarked ones. From
any root the panels are a trail: each column is what the one before it opened, so how you got
somewhere stays on the screen, and the trail is what gets handed to an agent. A remote page is
one more column, at its full address, so another team's plans sit in the same trail as ours,
and Backspace and `0` bring you back the same way. In the last column, the next one previews
what the cursor is on, so glancing is moving the cursor and stepping is enter; `/` filters a list,
or opens the palette, whose pick goes on the end of the trail; in a session the lens is the cart,
and `a` brings into it. The trail took over what floated above it, the faces, then the look and
its weighing; the palette was to go next, but a day with search as a column in the trail said
otherwise ("I think search is a resurrection of the palette in some way"): the trail is where
you've been, and the palette is how you find where to go, so it stays above the trail and adds to
it, and it's the next thing to critique. With nothing
chosen, home is four doors in a row, reading the docs (the default), a new focus, a lens, or
exploring, what each leads to previewed below it. A doc is read alone, in one pane, and explored on
the trail; the other three lead to a session in the end. In a session the lens is the ground, what you're shaping; when a draft is up, it takes
the ground. You leave a session from the status line, where "leave" sits beside its name, or
by `space l`. A session ends one of three
ways: a plan, when the code changes or use answers a guess; a view taken or retaken, when
understanding does; or nothing, the lens let go. Whatever it ends in is grounded only when
something is manifest in the code, a guide, or the use the record quotes. The workshop's own
things may point at what isn't grounded, because they go; what lasts may not. Coming home
changed what it is, not what it does: it's phoropter's own app now, held to phoropter's
premises, and a developer who runs `phoropter` gets both.

Read this when deciding whether something belongs to the record or the workshop, when a
root or the trail changes, when the workshop reaches another repository, or when a session ends
and nobody can say what it produced. How the client is built, its seams, is the housekeeping
view's.

How sure we are: the shape is phoropter-ui's, from days of use there, and its last take says
how each part was earned. Here it's an afternoon old: Jeff used `/s/` on phoropter's own
record and on a fake draft, and the notes it wrote were byte for byte the format. Whether
anything was lost in the move is what the next week of use says. The trail is two days old
and in daily use; the doors were used the day they landed, and their keys changed twice that day
(`F` and `H` were shift's look), which is how leaving moved to the status line. Remotes is an
hour old, used on help-desk's server, where software-center shows as adopted and bookmarked.
The preview has a day of Jeff's use and is settled ("really loving the preview pane"), with the
UI agent's swing into place on top; the search column lasted that day, and its replacement, `/`
opening the palette, is an hour old. Tobine's guess that gathering for a lens won't reach for the
palette by 2026-12-30 now reads differently: the palette is where finding lives, and the question
is whether using it loses your place. Jeff, the same day: "I've
noticed I've rarely opened this repo in nvim, or yazi, or even ls today - for some reason that
feels like progress is being made", the first use that speaks to the dream below.

Evidence wanted: a session begun and ended in `/s/` on a repository that isn't phoropter
(help-desk or software-center), saying which of the three ways it ended. A category in gathering Jeff stops
using, or wants; a cart for what gathering finds, which is the plan after the doors. Whether a
remote should open on what its publisher means for others (published, views, guides) rather
than its home (Jeff, 2026-12-23), and help-desk taking something from software-center through
it.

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
    quote: `export type Work = "drafting" | "session" | "exploring";`
    The three kinds of work, in code.
- `ui/src/app/trail.ts`
    quote: `export function stepOf(`
    A column of the trail as what it is, for the status line and the copy.
- `plans/2026-12-22-tammy.md › With no draft and no focus, home is three doors`
- `plans/2026-12-24-kantha.md › What a choice leads to shows below it as you move, and Enter goes in`
- `plans/2026-12-27-mantua.md › The workshop's home has a fourth door, "Read the docs", and it's the default`
- `plans/2026-12-27-mantua.md › A doc opened from the door is read in one pane, its passages marked quietly`
- `plans/2026-12-22-wincey.md › The panels are a trail of columns, the root first`
- `plans/2026-12-22-barege.md › The status line offers "leave" beside the session's name`
- `plans/2026-12-23-tobine.md › The column after the cursor previews what the cursor is on`
- `` plans/2026-12-24-gazar.md › `/` away from a list opens the palette, ready to type ``
- `plans/2026-12-23-bunting.md › Remotes is a gathering category, after Code`
- `plans/2026-12-23-bunting.md › A remote page is a column in the trail, at its full address`
    Another repository's record, read as any client reads ours.
- `ui/src/lens/resolve.ts`
    quote: `export function useResolution(site: string, refs: string[]): Map<string, Resolved> {`
    Research through the record: a lens's references found by walking the record's lists,
    never an address built from them.
- `snapshots/workshop-writes.md`
    What the workshop may write, and how the line is held on one origin.
- `snapshots/lenses.md`
- `snapshots/keyboard.md`
- `snapshots/seeing-code.md`
- `snapshots/housekeeping.md`
    How the client is built: its seams, and what's deferred.
