---
at: 2df4022
---

# Four modes, always named; the work decides which acts there are, never what a key means

**View (Claude, retaken with genappe, after the key table; before that with tammy, and first from phoropter-ui's last take of the keyboard):**
the workshop's keyboard is vim's and Niri's, Jeff's hands first, and where you are is two
things at once, both named on the mode line: the **mode**, what the hands are doing
(Normal, Insert, Weighing, Looking), and the **work**, what they're doing it for (a
session, drafting, or exploring). They cross, and they do
different jobs: the mode and the place inside it decide what a key means; the work decides
only which acts exist, so a key learned in one work means the same in all of them. In Normal
a bare key moves or looks or adds; taking away and ending is never one key. The leader,
`space`, holds the rest, and which-key shows what follows, including every button on the
stop, numbered in the order it's drawn, so nothing has to be remembered and no chord the
browser owns is taken. A key presses a button that's on the screen, so the mouse and the keys
reach the same things. Coming home changed none of it: the client moved as it was. What
changed around it is that the record at `/` has no keys of its own, and an agent reading it
needs none. The trail kept to it: `h`/`l` walk the columns, enter goes deeper, backspace breaks
the trail where you are, and `0`, vim's start of the line, goes back to the start, with a
button for it. Holding shift is the look, so shift owns every capital letter: a key that needs
one collides with it, which is why the start is `0` and not `H`.

Read this before adding a key, a mode or a kind of work, or when Jeff catches himself saying "but
let's make an exception here".

How sure we are: phoropter-ui's last take says how each rule was earned in use, and that
assistive technology was never designed for: accessibility is poor right now. Here, two days of
Jeff's use, which found two collisions (`H`, then `F`, under shift) by hand. Since genappe the
rebindable keys are one table (`ui/src/app/keymap.ts`) with a test that no two collide and none
needs shift, and a developer rebinds them in the settings file's `"keys"`, held to the same
rules. The library's, the look's and a text box's keys aren't in it yet.

Evidence wanted: a key whose meaning moves with the work, which would break the rule; and a
first look at the workshop with a screen reader.

What it's for: keeping the keyboard honest as the workshop grows here.

- `ui/src/app/modes.tsx`
    quote: `export type Mode = "Normal" | "Insert" | "Weighing" | "Looking";`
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
