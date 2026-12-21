---
head: 8379cc0
---

# As built: one colour for the ground, on the rail and every title bar, from tokens

As planned. Seen in Chrome in dark mode with a session and with a draft, and in light mode with a
draft; exploring's grey was seen by setting it by hand on the library. The client's type check and
24 tests pass. `dist/` isn't rebuilt here, since this is a branch.

## Chose: The rail puts the ground on the page, and the shades follow
- where: `ui/src/app/rail.tsx`
- quote: `document.documentElement.dataset.ground = kind?.toLowerCase() ?? "none";`
- where: `ui/src/tokens.css`
- quote: `:root[data-ground="session"] { --ground-hue: 245; --ground-tint: 1; }`

**Because (Claude, not asked):** the rail already works out whether there's a draft or a session, so
nothing else has to ask, and a component never learns which ground it's on. Until the rail's
queries answer, a page is grey for a moment.

## Chose: More colour in the soft shades than first tried
- where: `ui/src/tokens.css`
- quote: `--ground-soft: oklch(28% calc(0.05 * var(--ground-tint)) var(--ground-hue));`

**Because (measured, then Claude, not asked):** the soft shades are what the rail shows most of the
time, and the first ones were nearly alike. With red-green colour blindness simulated (both common
kinds, at their strongest), a session's and a draft's soft shades went from about 5 apart to 7 or
more in light mode and 9 or more in dark, where 2 is about the least a person can see side by side.
Text on every shade measures at least 6 to 1.

## Answered: Blue, amber and grey can be told apart at a glance
**Answer (Claude):** not tested. The simulation above says they should be; nobody has used them yet.
