---
at: de44e2e
---

# Three modes, always named; the work decides which acts there are, never what a key means

**View (Claude, retaken with mantua, for home's fourth door and a doc read alone; with kantha, for home's keys; before that with gazar, when `/` came to open the palette, with perse, for where the cursor starts in a column, with tobine, after the look went into the trail, with genappe and tammy, and first from phoropter-ui's last take of the keyboard):**
the workshop's keyboard is vim's and Niri's, Jeff's hands first, and where you are is two
things at once, both named on the mode line: the **mode**, what the hands are doing
(Normal, Insert, Weighing), and the **work**, what they're doing it for (a
session, drafting, or exploring). They cross, and they do
different jobs: the mode and the place inside it decide what a key means; the work decides
only which acts exist, so a key learned in one work means the same in all of them. In Normal
a bare key moves or finds or adds; taking away and ending is never one key. Weighing is what's
left of a mode that once had raised sheets: enhance and the library, laid over the work. The leader,
`space`, holds the rest, and which-key shows what follows, including every button on the
stop, numbered in the order it's drawn, so nothing has to be remembered and no chord the
browser owns is taken. A key presses a button that's on the screen, so the mouse and the keys
reach the same things. Coming home changed none of it: the client moved as it was. What
changed around it is that the record at `/` has no keys of its own, and an agent reading it
needs none. The trail kept to it: `h`/`l` walk the columns, enter goes deeper, backspace breaks
the trail where you are, and `0`, vim's start of the line, goes back to the start, with a
button for it. Glancing needs no key since tobine: in the trail's last column, the next column
previews what the cursor is on, and enter or `l` steps into it, so what was the look (holding
shift) and its pin (weighing a page in a raised sheet) went, the way the faces did, into the
trail. In a column you've been in, the cursor is where you left it; in a new one it starts where you came
in, on the entry you followed or, on a page opened whole, the first stop already on the screen,
and the column doesn't move. With no stop on the screen there's no cursor until `j`, and the keys
are the page's own. The cursor is a ring; what you followed out of a column is filled in the
ground's colour, so the way you went and where you are never look alike. `/` finds: in a list it filters the list, and anywhere else it opens the palette, ready to
type, whose pick goes on the end of the trail (a search column at the trail's end lasted a day:
"it feels a little weird it being in the path"); `a` brings into the session's lens from the
trail or the palette. Home with nothing chosen moves the same way: `h` and `l`
across its four choices, `1` to `4` straight in, `j` or enter down into what the current one shows
below, `k` from its top back up to the row. A doc read alone has one key of its own, `l`, which
explores it on the trail: to the right, into it, as everywhere. Shift is free now, but the table
still takes no capitals, which is the keyboard's next question (Jeff wanted `$` for the last
column); the leader, `space`, is the next hidden thing Jeff would like to see go.

Read this before adding a key, a mode or a kind of work, or when Jeff catches himself saying "but
let's make an exception here".

How sure we are: phoropter-ui's last take says how each rule was earned in use, and that
assistive technology was never designed for: accessibility is poor right now. Here, three days of
Jeff's use, which found two collisions (`H`, then `F`, under shift) by hand, and led him to call
the look "almost in palette territory ... a backdoor". The preview has a day of Jeff's use
("really loving the preview pane ... makes it *feel* 'snappier'"); `/` opening the palette is an
hour old, walked headless. Since genappe the
rebindable keys are one table (`ui/src/app/keymap.ts`) with a test that no two collide and none
needs shift, and a developer rebinds them in the settings file's `"keys"`, held to the same
rules, `/` among them. The library's and a text box's keys aren't in it yet.

Evidence wanted: a key whose meaning moves with the work, which would break the rule; a first
look at the workshop with a screen reader; Jeff holding shift expecting the look (tobine's guess); a key pressed on
arriving that does nothing, for want of a cursor (perse's).

What it's for: keeping the keyboard honest as the workshop grows here.

- `ui/src/app/modes.tsx`
    quote: `export type Mode = "Normal" | "Insert" | "Weighing";`
- `plans/2026-12-23-tobine.md › The column after the cursor previews what the cursor is on`
- `` plans/2026-12-24-kantha.md › `h` and `l` go across, `j` goes down into it, and `k` from its top comes back ``
- `` plans/2026-12-27-mantua.md › "Explore this doc" opens it on the trail, and its key is `l` ``
- `plans/2026-12-23-perse.md › The cursor starts on what you followed, when the address names it`
- `` plans/2026-12-23-perse.md › With no stop on the screen, there's no cursor until the first `j` ``
- `plans/2026-12-23-tobine.md › The look goes: held shift shows nothing, and Shift+A and Shift+P go with it`
- `ui/src/app/modes.tsx`
    quote: `export type Work = "drafting" | "session" | "exploring";`
- `ui/src/app/keymap.ts`
    quote: `export function problems(keys: Keymap): string[] {`
    The rules every binding is held to, the defaults and a person's own alike.
- `ui/src/app/keys.tsx`
    quote: `const whichKeyDelay = 400;`
    The leader's which-key, after a pause, as nvim's.
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/keyboard.md`
    Its last take there: every key, where each rule came from, and what's still marked amber.
- `` plans/2026-12-21-serge.md › The client moves in under `ui/`, and the binary embeds its build ``
