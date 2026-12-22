---
at: 795306e
---

# Housekeeping: the code's condition, and what we've chosen to leave for later

**View (Claude, the first take, after the solid-ground sprint of 2026-12-22; Jeff's idea, that saying "we should do some housekeeping" means retaking this view):**
the workshop's client came out of two fast days with five seams where it had grown by
convention, and a sixth thing missing: a way to see itself fail. Each is now one place. A
column's kind is read once, by `kindOf`. What `j`/`k` land on and what a key presses are typed
(`asStop`, `act`), not attributes remembered by hand. The keys are one table, with a test that
none collide or need shift, and a developer can rebind them. The session is six files, not one.
And a smoke check drives a headless browser, keys included, so a crash or a list the keys can't
reach is found before Jeff finds it. That check is the round's biggest change, because it moved
a kind of finding from the person to the machine: whether something crashes or reaches is the
machine's to say; whether it looks and feels right is still Jeff's. Read the evidence in order
and it's a tour of the round: the symptom, the eyes, stops, keys, the move.

Still deferred, each since the round that first left it:
the library's, the look's and a text box's keys, outside the key table (since solid-ground);
`lenses.tsx`, about 1,450 lines, not yet split (since solid-ground); how Plans and Code look,
for the styling instance (since solid-ground); the home page's doors, not run by the smoke
check (since solid-ground); and the trail's copy naming its root without pointing at its file
(since solid-ground).

Read this when someone says "we should do some housekeeping": retake it. The retake replaces
this round's tour with the next one's, keeps every deferral still standing with the round it's
from, and says which were done or declined for good. Between takes, how far behind this view is
counts the plans landed since the last clean-up.

How sure we are: the seams are measured (the type check, 40 tests and the smoke check pass on
each). That a deferral repeated across rounds is a signal worth seeing is a guess, one take old.

Evidence wanted: a deferral that survives two retakes, and whether seeing it repeat changed
what we did about it.

What it's for: a running account of the code's condition, round by round, and of what keeps
being put off.

- `plans/2026-12-22-calendered.md`
    The symptom, in its intro: gathering's Lenses crashed, and only Jeff could see it, because a
    column's path was read in five places and two disagreed.
- `` plans/2026-12-22-calendered.md › `kindOf(path)` says everything about a column, once ``
- `ui/src/renderers/session/panels.tsx`
    quote: `export function kindOf(path: string): Kind {`
- `` plans/2026-12-22-crash.md › `deno task smoke` opens the workshop's main addresses headless and fails on a crash ``
- `plans/2026-12-22-grogram.md › It walks the trail by keys and says where it went`
- `ui/smoke.ts`
    quote: `async function walk(browser: Browser): Promise<string[]> {`
    What the trail promises, said as a walk.
- `plans/2026-12-22-drabbet.md › Stops and acts come from one module, and an act's name is a type`
- `` plans/2026-12-22-harrateen.as-built.md › `stop` is now `asStop` ``
    The trap: `stop` compiled without its import, as the browser's own `window.stop`.
- `ui/src/app/stops.ts`
    quote: `export const asStop = { "data-entry-block": "" } as const;`
- `plans/2026-12-22-genappe.md › A test says no two commands collide, and what no key may be`
- `ui/src/app/keymap.ts`
    quote: `export function problems(keys: Keymap): string[] {`
- `plans/2026-12-22-genappe.md › The library's, the look's and a text box's keys, in this plan`
    Deferred: a decline, carried in the list above.
- `plans/2026-12-22-genappe.md › Moving to TanStack Hotkeys, here`
    Declined for now, to be weighed against the table in use.
- `` plans/2026-12-22-bolting.md › Six modules under `renderers/session/`, and `session.tsx` re-exports them ``
- `plans/2026-12-22-harrateen.md › A place in a list is one line, a stop: its directory quiet, its name plain, its entries`
    Deferred: the styling of Plans and Code, the styling instance's.
