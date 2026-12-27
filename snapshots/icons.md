---
at: de44e2e
---

# An icon helps the eye and never replaces the word, and its credit ships with it

**View (Claude, retaken with mantua, for home's fourth picture; with kantha, for home's three pictures; before that after paduasoy moved the set to Lucide, which Jeff chose):**
in the workshop an icon sits before the word it goes with, and the words stay, because
they're the record's vocabulary. Each icon is a file in `ui/src/icons/` named for what it
means, not what it shows, drawn as a CSS mask in the text's colour, so it follows the theme
and never needs markup. A name with no file draws loud on purpose, so a hole is found by
looking; there are none now. The files come from one set, Lucide, copied in one at a time. A set
is replaced whole or not at all, and because the names are ours, replacing it changes no
component. Home's four pictures are the one exception, and aren't icons in this sense: Jeff chose
them from the Noun Project, they're many times the size, and they never sit among the others. They
still have their words, a title and a line each. Its licence asks that its notice go with every copy, so the whole licence is in
`ui/src/icons/LICENSE.md`, inside phoropter's binary, served at `/s/credits` and linked from the
status line's "more".

Read this before adding or swapping an icon, or changing how the workshop ships.

How sure we are: the names being ours has been tested once, by this swap: every drawing changed and
no component had to. The last take wondered whether a line of credit was enough for the old set's
licence; shipping Lucide's whole notice leaves nothing to wonder about. The shapes that say whether a
quote was found are marks, not icons: they're drawn in code, and this view doesn't cover them.

Evidence wanted: something the workshop needs to say that Lucide has no drawing for.

What it's for: keeping the borrowing honest.

- `ui/src/app/Icon.tsx`
    quote: `// is a span that takes the text's colour (no innerHTML: the SafeHtml rule holds). A name with`
- `ui/src/icons/LICENSE.md`
    Lucide's licence, whole, and what was changed.
- `plans/2026-12-21-paduasoy.md › Every icon is redrawn from Lucide, under the name it has`
- `plans/2026-12-24-kantha.md › The three pictures aren't from Lucide, and are home's only`
- `plans/2026-12-27-mantua.md › The workshop's home has a fourth door, "Read the docs", and it's the default`
- `plans/2026-12-21-serge.md › The icons' credit ships with the binary`
- `internal/workshop/app.go`
    quote: `if rest == "credits" {`
- `ui/src/renderers/session.tsx`
    Against: closing a panel, and opening a row to the right, are icons with no word beside them,
    only a title on hover.
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/icons.md`
    Its last take in phoropter-ui, where the rule was earned.
