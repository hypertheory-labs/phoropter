---
base: 5718885
---

# The record's home faces outward: what this is, its docs, what's been decided lately

The published home answers "what is this?" with the README's first paragraph, and then starts with
the views: the team's alarms, which mean nothing to someone arriving with a link. It never says
whether this is for them, or where to start. Jeff, looking at it: the first paragraph "is a bit
limiting", and the home has "no connection to what I see when I go in via the workshop ... something
off-putting about starting out with us working from two different surfaces."

This plan does the outward-facing page; joining the two surfaces is a bigger question, put off below.
It's worked out against software-center as much as phoropter, since that's the kind of repository
most sites will be: an application with plans, not the tool itself. Drafted and converted
2026-12-27; Jeff took both fallbacks.

## Decision: The home opens with `docs/index.md` when there is one, and the README's opening when not
- where: `internal/site/render.go`
- quote: `func readmeHTML(s *Site) string {`
- where: `plans/2026-12-13-pongee.md › The front door takes the README's next paragraph when the first ends with a colon`

**Because (Jeff: "Wondering if we have a convention where if there is some 'magic named' doc ... that
is what shows?"):** a README is written for someone about to install or build, and its opening is
squeezed to fit. A team that wants its site to say more writes `docs/index.md`, the name docs sites
already use for their front page; it's a doc like any other, listed in `docs/`, grounded by a plan,
and the home shows it: its title and everything before its first `##` heading, then "Read the rest"
when there's more, so the home stays a front door and the doc can be as long as it needs (Claude's
fallback). Jeff: "let me know when we have to have a conversation about 'ok, is it docs, or is it
config?'" That's when a team keeps its docs, or its front page, somewhere phoropter doesn't look
(dornick's note); until then the names are the convention.

## Decision: Below the opening, the docs, then recent plans, then everything else as one row of links
- where: `internal/site/render.go`
- quote: `<h2>Views</h2>`

**Because (Claude; Jeff: "your list of what you'd put is good"):** someone arriving wants, in order,
what this is, whether it's for them and where to start. The docs answer the last two, each with its
first sentence, "What phoropter is" among them as the site's `about/`. Recent plans show the method
working instead of describing it. Views, plans, guesses, deferred, files and symbols stay one click
away, as a compact row, for whoever already knows the record. The views section leaves the top: it's
the team's, and the workshop is where the team works. A served site's home is the same page as a
published one's (Claude's fallback; Jeff: "It's sort of what the workshop is for").

## Decision: The lists keep their microdata, so the workshop's remote home still reads them
- where: `ui/src/renderers/session/gathering.tsx`
- quote: `const wanted = ["published", "views", "docs", "guides"];`

**Because (frieze):** the workshop shows another repository's site by reading its home's lists by
title. The compact row is still those lists, marked up as now.

## Decision: software-center gets a `docs/index.md`, written and grounded there, as the first one

**Because (Claude):** the convention needs a real one to be judged by, and software-center is the
repository Jeff wants to think about the home in. Written as a plan's work there, grounded by that
plan's as-built, like cambresine.

## Decline: A read-only workshop on published sites, offered from the record's home, here
- where: `` plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token ``

**Because (Jeff: "I want to revisit a 'readonly version' of the workshop ... reloads at /s/, with the
react app, but that is the reworking of 'index' there"):** it's what would join the two surfaces, and
it crosses serge's line twice: the record would have to offer the workshop, which it never links to,
and the offer can't be made by a script on a page that runs none. That's its own plan, a revisit of
serge. Jeff, asking why he wants it: "it's really stuff like that", mermaid drawn, "maybe search,
sorting, filtering ... wonder how far we can get with 'progressive enhancement' and not going full
react?" So the revisit weighs two shapes: the record's pages allowing one script of phoropter's own
that enhances them in place (diagrams, search, sorting), or the workshop's client shipped read-only
at `/s/`. Either relaxes the record's "runs nothing"; neither lets the record write.

**Until:** this home has landed and been looked at on both published sites.

## Decline: The repository's name made prominent in the workshop, still
**Because (Jeff, waiting on it since 2026-12-26 "because of the two surfaces"):** it belongs with the
read-only workshop, when the record's home and the workshop's are thought about together.

**Until:** the read-only workshop's plan.

## Guess: Someone arriving at a published site finds a doc to start with before they find the views
**Disproved if:** Jeff, or someone he shows software-center's site to, goes to the views or the plans
first, looking for where to start.
