---
head: 9f88023
---

# As built: Plans and Code are lists of stops

As planned. The smoke check is green: every list in gathering opens by enter and goes one deeper,
and the trail's keys do what the table says. The client's type check and 40 tests pass. How the
two lists look, and a tree by directory, are left for the styling instance.

## Answered: The smoke check's walk passes once both lists have stops
**Answer (Claude):** held. Red on Plans and Code before, green after, with nothing else changed
in the walk.

## Changed: `stop` is now `asStop`
- where: `ui/src/app/stops.ts`
- quote: `export const asStop = { "data-entry-block": "" } as const;`

**Because (measured):** the place's row was written with `{...stop}` before its import was, and
the type check passed: `stop` is also the browser's own `window.stop`, a function, which
spreads to nothing. A row would have silently had no stop. `asStop` has no global to fall back
on, so a missing import is an error. Drabbet named it; every file that used it was checked to
import it.
