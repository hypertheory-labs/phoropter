---
at: c287ea0
---

# The workshop is where the record gets made, beside it at `/s/`

**View (Claude, retaken in aerophane, when a built site came to carry the docs' reader; in samite, when its tour went to `docs/the-workshop.md` and the keyboard's, seeing code's and the icons' claims came here; before that with mantua, kantha, gazar, tobine, bunting and tammy, and first from serge and phoropter-ui's last take of what it was for):**
phoropter is the record, and the workshop at `/s/` is where the record gets made, by the same binary,
in the same repository, at the same address. The line between them is the point: the record never
links into `/s/`, the workshop reads the record only as any client does, other repositories' published
records included, and a built site never contains it. The workshop is lenses and drafts; what a built
site may carry is its client reading only, the docs' reader at `s/`, which writes nothing and reads only
that site's own pages. The work is three kinds, each with a root: a
session (its lens), drafting (the draft), and exploring when there's neither (the record's
categories); from any root the panels are a trail, so how you got somewhere stays on the screen and is
what gets handed to an agent. A session ends one of three ways: a plan, a view taken or retaken, or
nothing, the lens let go; whatever it ends in is grounded only when something is manifest in the
code, a doc, or the use the record quotes, so the workshop's own things may point at what isn't
grounded and what lasts may not. Code is reached from its decisions and the decisions from the code,
never through a file tree. On the keyboard, the mode and the place decide what a key means and the
work only which acts exist, so a key means the same in every kind of work; a key presses a button
that's on the screen, so the mouse and the keys reach the same things; and nothing that loses work is
one key. Weighing is the only mode besides Normal and Insert, and it's only the name for something
laid over the trail. An icon helps the eye and never replaces the word, and its credit ships in the
binary. How it all works, the doors, the trail, the palette and the keys, is the doc's.

Read this when deciding whether something belongs to the record or the workshop; before adding a key,
a mode, a kind of work, a way to open code, a list of files, or an icon; when the workshop reaches
another repository; or when a session ends and nobody can say what it produced. When a change alters
what the doc describes, the doc changes in the same work.

How sure we are: the shape is phoropter-ui's, from days of use there, and a week of daily use here.
The trail, the preview and the doors are in daily use, and within days Jeff noticed he'd rarely
opened the repository in nvim, yazi or even `ls`. The keys are one table with a test that no two collide and none
is a capital. Modes are fading as a concept as the interface gets clearer (Jeff, 2026-12-28), which is
why Weighing is now only a name. Assistive technology was never designed for: accessibility is poor
right now, and that's a view as much as the rest.

Against: closing a panel and opening a row to the right are icons with no word beside them, only a
title on hover. Backspace breaks the trail where you are in one key, which "nothing that loses work"
allows only because the trail is a place, not work.

Evidence wanted: someone outside the pair reading a published site's docs in its reader, and whether
they ever reached the record from it. A session begun and ended in `/s/` on a repository that isn't phoropter, saying which
of the three ways it ended. A key whose meaning moves with the work. A session where the pair needed a
file tree and missed it. A first look at the workshop with a screen reader. Something it needs to say
that Lucide has no drawing for.

What it's for: the view the workshop is held to first. Jeff's dream for it, quoted in phoropter-ui's
last take, is that it becomes where a developer works, not only where the record gets made; if that
holds, this view is where it's said.

- `` plans/2026-12-21-serge.md › Barathea's premise is reworded: the workshop is beside the record, behind `/s/` ``
    The line, as a premise.
- `premises.md`
    quote: `` **Phoropter is the record; the workshop is beside it, at `/s/`.** ``
- `ui/src/app/modes.tsx`
    quote: `export type Work = "drafting" | "session" | "exploring";`
    The three kinds of work, in code.
- `ui/src/app/modes.tsx`
    quote: `export type Mode = "Normal" | "Insert" | "Weighing";`
- `plans/2026-12-28-samite.md › Weighing stays, as the name for something laid over the trail`
- `` plans/2026-12-28-samite.md › "Taking away and ending is never one key" becomes "nothing that loses work is one key" ``
- `plans/2026-12-22-wincey.md › The panels are a trail of columns, the root first`
- `plans/2026-12-23-bunting.md › A remote page is a column in the trail, at its full address`
    Another repository's record, read as any client reads ours.
- `ui/src/app/keymap.ts`
    quote: `export function problems(keys: Keymap): string[] {`
    The rules every binding is held to, the defaults and a person's own alike.
- `ui/src/app/zoom.tsx`
    quote: `function useStanding(t: ZoomTarget): Standing[] {`
    From lines of code to the decisions standing on them.
- `internal/workshop/reads.go`
    quote: `out, err := w.git("show", body.Commit+":"+body.Path)`
    The file, read from git at a commit, never written.
- `ui/src/app/Icon.tsx`
    quote: `// is a span that takes the text's colour (no innerHTML: the SafeHtml rule holds). A name with`
- `ui/src/icons/LICENSE.md`
    The icons' licences, whole, served at `/s/credits`.
- `ui/src/lens/resolve.ts`
    quote: `export function useResolution(site: string, refs: string[]): Map<string, Resolved> {`
    Research through the record: a lens's references found by walking the record's lists, never an
    address built from them.
- `published/the-workshop.md`
    The tour and the keys, product now.
- `plans/2026-12-28-aerophane.md › The workshop is lenses and drafts; a built site may carry a reader, which writes nothing`
- `ui/src/app/reader.ts`
    quote: `export const reading = token === "";`
    The reader is the same client with no token, and so with none of the workshop's endpoints.
- `snapshots/writing.md`
    What the workshop may write, and how the line is held on one origin.
- `snapshots/lenses.md`
- `snapshots/pointing-at-code.md`
    The record's side of reaching code from its decisions.
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/what-the-app-is-for.md`
    Its last take there: how each part was earned, the three endings, and Jeff's dream.
