---
base: 6aeac8d
revisits: plans/2026-12-21-duffel.md
---

# One colour for the ground, on the rail and every title bar, from tokens

Duffel gave the rail a colour and left the next step for later: the panels adopting it, and a
third colour for when there's no session and no draft. Jeff asked for that step now, and for the
styles to move, slowly, to design tokens, since colour schemes will be configurable one day.
What moved since duffel is that the colour has a second job. On the rail alone, green and amber
only had to be noticed; on every title bar they have to be told apart.

## Decision: The rail and every pane's title bar take the ground's colour
- where: `` plans/2026-12-21-duffel.md › The panels taking the rail's colour, and a third colour for exploring ``
- where: `ui/src/renderers/session.tsx`
- quote: `current ? "border-sky-200 bg-sky-50 text-sky-900" : "border-stone-200 bg-stone-50 text-stone-500"`
- where: `ui/src/app/Library.tsx`
- quote: `<p className="border-b border-sky-200 bg-sky-50 px-4 py-1.5 text-xs font-semibold text-sky-900">`

**Because (Jeff, then Claude for the sheets):** "I'd like that collapsed bar, and the title bar
of each pane to be the same (or shades of the same, where differences are needed)." The raised
sheet and the library have title bars too, drawn in the panels' blue today, so they follow.

## Decision: Two shades: strong where the keys act, soft elsewhere
- where: `` plans/2026-12-21-duffel.md › Muted on the ground, coloured off it: a lens green, a draft amber ``

**Because (Claude, not asked):** a difference is needed in two places, and it's one difference.
The current panel has to stand out from the other, and the rail has to stand out once you've
walked off the ground. So duffel's muted and coloured hold, as shades of one colour. The shades
differ in lightness, not only in hue.

## Decision: A session is blue, a draft amber, and exploring grey
- where: `` plans/2026-12-21-duffel.md › Muted on the ground, coloured off it: a lens green, a draft amber ``

**Because (Jeff for three colours; Claude, not asked, for which):** green and amber are close to
the same colour with red-green colour blindness, the common kind. Blue and amber stay apart, and
a grey with almost no colour stays apart from both. The rail's words still say which it is, so
colour is never the only sign.

## Decision: The colours are tokens named for their job, made from one hue per ground
- where (new): `ui/src/tokens.css`
- where: `ui/src/index.css`
- quote: `/* Dark mode (velveteen): every scale flipped end to end, so each component goes dark`

**Because (Jeff for tokens; Claude, not asked, for the shape):** a component says
`bg-ground-strong`, not a colour, and the ground's shades are worked out from a hue and an amount
of colour, so a scheme can later change two numbers. Only the ground moves in this plan. The
flipped scales stay until the last component stops naming a colour, and each later group (text,
surfaces, what's asked of you) can move by itself.

## Guess: Blue, amber and grey can be told apart at a glance
**Disproved if:** Jeff, using all three, mistakes one for another or has to read the rail to know.
