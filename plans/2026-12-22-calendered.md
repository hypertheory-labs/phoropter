---
base: d6734c7
---

# One table of panel kinds: a column's path is read once

A column's path (`@draft/<id>`, `@guess/…`, `@lenses`, `@item/…`, `plans/…`) is read by regexes
in five places: the panel's renderer, its title, the trail's step, the status line's record
link, and which page queries run. Each kind added since the panels began touched all five, and
when two disagreed, gathering's Lenses crashed (one place read its cache as a page). Second plan
of the clean-up sprint (the lens `solid-ground`).

## Decision: `kindOf(path)` says everything about a column, once
- where: `ui/src/renderers/session.tsx`
- quote: `function PanelPage({ site, path }: { site: string; path: string }) {`
- where: `ui/src/renderers/session.tsx`
- quote: `function usePanelTitles(site: string, stack: string[]): string[] {`
- where: `plans/2026-12-22-wincey.as-built.md › A column's kind and its reference live in one module, with tests`

**Because (Claude, not asked):** for a path it gives whether the column is a record page (read
through the page query) or the workshop's own, how to draw it, its title, its step on the trail,
its record address, and whether it needs the draft. The renderer, the titles, the steps and the
record link all ask it, so a new kind is one entry, and a column that isn't a page can't have its
cache read as one. Titles and steps come from one hook, with one set of queries.

## Decision: Every column the record has gets a record link
- where: `plans/2026-12-21-sacking.md`

**Because (Claude, not asked):** the old rule, spread over a condition, left out the draft's
whole and its outline, and a guess, which the record does have (the draft page; the guess's plan).
The table names each kind's record or none, so the rule is read off it.

## Decision: Nothing a person sees changes otherwise
**Because (Claude, not asked):** it's a refactor. The smoke check (crash) and the client's tests
pass before and after.
