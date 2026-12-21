---
base: 32141ca
---

# The workshop's status line: the nav bar goes, and where you are is said along the bottom

From Jeff's first afternoon in `/s/` after serge, gathered in the lens `ui-tidy` (the focus):
the "copied" indicator never goes away, the nav bar at the top can go, and the floating mode
indicator becomes a vim-like status line all the way across the bottom. And one more, from
having four repositories open: every workshop tab in the browser says "phoropter workshop",
so you can't tell which repository a tab is.

This round is structure only: what goes where, and what keys it. Colour, and cues for what
you're looking at, come later, mostly as palette work. Small visual changes go to another
instance, which reads the views first.

## Decision: The nav bar at the top goes
- where: `ui/src/app/router.tsx`
- quote: `<header className="sticky top-0 z-20 flex items-end gap-1 border-b border-stone-300 bg-stone-100 px-2 pt-2">`

**Because (Jeff, then Claude):** everything on it either has a better home or isn't needed:
the faces go to the status line's work segment, the theme and the credits to its right end,
new lens to the palette, refresh to its key, and the site tabs away (below). The page gets the
height back.

## Decision: The mode line becomes a status line, all the way across the bottom
- where: `ui/src/app/modes.tsx`
- quote: `export function ModeLine({ libraryOpen, focus }: { libraryOpen: boolean; focus: string | null | undefined }) {`

**Because (Jeff):** it already names the mode, the work and the place, so it's where "where you
are" lives, as vim's does. Left to right: the mode, the work and the place; then passing
messages; then the theme and a gear at the right end.

## Decision: The work segment is the face switch
- where: `ui/src/renderers/session.tsx`
- quote: `export function FaceSwitch() {`

**Because (Claude):** the work segment already says "session", "tending views" or "sorting
questions", which is which face you're on. Made into buttons (session, views, questions, and
the draft when one is up), it's the face switch, and the bar's switch and draft tab need no
other home. It needs no new key: the keyboard view's rule numbers every button on the screen
under the leader, so which-key lists them.

The faces get no letters of their own under the leader (Claude, unanswered, so its
fallback): letters would be keys someone assigned, and the numbered buttons already reach
them; a letter can come later if the numbers keep being looked up.

## Decision: Passing messages show on the status line for a few seconds, then go
- where: `ui/src/renderers/copy.tsx`
- quote: `<code className="truncate text-xs text-emerald-700" title={shown.text}>copied: {shown.text}</code>`

**Because (Jeff):** "copied" stayed forever. One place for every passing message, as vim's
message area is: "copied: …" and the like, for five seconds, then gone. Copy itself doesn't
change in this plan.

## Decision: The theme and a gear sit at the right end; the gear holds the credits, the repository and the record
- where: `ui/src/app/theme.tsx`

**Because (Jeff):** the toggle moves as it is. The gear opens a short list: the icons' credits
(serge said they must stay reachable), the repository, read from the record's
`rel="repository"` link like any client, and the record at `/`. Each is a button, so each has a
key.

## Decision: Refresh keeps its key and loses its button
- where: `ui/src/app/api.ts`
- quote: `export function useRefresh(): () => void {`

**Because (Claude):** the browser's reload loses your place; the app's refresh refetches what's
on the screen and keeps the cursor and an open palette (boucle). So the key stays, and the
button goes, since the browser has one.

## Decision: New lens moves into the palette
- where: `ui/src/app/Library.tsx`

**Because (Jeff):** starting a lens is something you look for, like everything else the
palette holds.

## Decision: The site tabs go, and the local site is the default at `/s/`
- where: `ui/src/app/router.tsx`
- quote: `const page = createRoute({ getParentRoute: () => root, path: "/s/$site/$", component: SitePage });`

**Because (Jeff, here and answering the fake draft):** the tabs were how a bookmarked site was
read, and nobody does that yet. With them gone, `/s/<path>` is this repository's record at
`<path>`, so copying a path from the workshop drops `/s/`. An old `/s/local/…` address is a 404
(Jeff's answer). Reading another published site comes back later, through the palette, from any
address.

## Decision: A workshop tab's title says which repository it is, first
- where: `ui/index.html`
- quote: `<title>phoropter workshop</title>`

**Because (Jeff, with four repositories open):** every workshop tab said "phoropter workshop".
It says the repository first, then where you are: "help-desk · session", "phoropter · tending
views", "phoropter · plans/serge". A narrow tab keeps the first word.

## Decision: The record's pages put the repository first in their titles too
- where: `internal/site/render.go`

**Because (Jeff, choosing Claude's fallback: "I really think that's an elegant way to do
it"):** they end with it today ("… · phoropter at 32141ca"), so a narrow tab cuts it off.
"phoropter · The workshop comes home… · 32141ca" keeps the commit at the end. The microdata
doesn't change, so nothing reading the site breaks; the golden test compares microdata.

## Decline: A colour per repository, now
- where: `ui/src/app/theme.tsx`

**Because (Jeff):** a colour per repository, like John Papa's Peacock for VS Code, may help more
than colour per thing on screen. But where it lives (in the repository, so everyone sees the
same, or in each person's settings, by repository) is the configuration question, and that's a
magnet. The title fixes the tab first.

## Decline: Removing bookmarks from the settings file
- where: `internal/workshop/settings.go`

**Because (Claude, then Jeff):** nothing reads them once the tabs go, but they're the person's,
and the palette may read them when other sites come back. They stay, unused. Jeff: what will
change is what those links mean in the settings, which is one reason for a configuration view.
