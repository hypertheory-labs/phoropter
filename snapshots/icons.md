---
at: 2594f23
---

# An icon helps the eye and never replaces the word, and its credit ships with it

**View (Claude, from phoropter-ui's last take of icons, serge, and the credit as it ships now; taken at Jeff's ask, as one of the six views serge brought here; not yet read by Jeff):**
in the workshop an icon sits before the word it goes with, and the words stay, because
they're the record's vocabulary. Each icon is a file in `ui/src/icons/` named for what it
means, not what it shows, drawn as a CSS mask in the text's colour, so it follows the theme
and never needs markup. A name with no file draws loud on purpose, so a hole is found by
looking. The files are borrowed from one set, NoviAir's, under CC BY 4.0, and borrowing them
is owing credit wherever they go. Since coming home they ship inside phoropter's binary, and
so does their credit: `ui/src/icons/LICENSE.md`, served at `/s/credits` and linked from the
workshop's header. That closes the Against phoropter-ui's last take kept for the port.

Read this before adding or swapping an icon, or changing how the workshop ships.

How sure we are: the credit is served and linked (a Go test fetches it); whether CC BY wants
more of a binary than that hasn't been checked with anyone.

Evidence wanted: a second icon set, which this view would say not to mix in.

What it's for: keeping the borrowing honest.

- `ui/src/app/Icon.tsx`
    quote: `// is a span that takes the text's colour (no innerHTML: the SafeHtml rule holds). A name with`
- `ui/src/icons/LICENSE.md`
    NoviAir's credit, in their words, and what was changed.
- `plans/2026-12-21-serge.md › The icons' credit ships with the binary`
- `internal/workshop/app.go`
    quote: `if rest == "credits" {`
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/icons.md`
    Its last take there, with its Against for this port.
