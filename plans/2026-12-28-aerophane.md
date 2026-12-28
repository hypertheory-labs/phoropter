---
base: 9f0498a
---

# A built site carries a reader for its docs: the workshop's client, reading only, at `s/`

Jeff, on 2026-12-28, after tussah put `docs/index.md` beside the doors: "The docs are such a great
addition - actually, centerpiece. It's the 'way in' for people", and of a read-only workshop on a
published site, "about 95% sure I'd want the docs, about 75% sure the 'Explore'". Then: "So,
'workshop' would then be lenses and drafts. I don't think the record needs to know about `/s/`", and
"let's do a plan for docs." This is the docs half. Explore waits until the docs reader has been used.

What makes it small: the workshop's client already reads another repository's published site from the
browser, through its pages, rels and microdata (bunting), and the docs' frame and the index home read
only pages. What a static site can't answer is the workshop's endpoints, and the docs need none of them.

## Decision: The workshop is lenses and drafts; a built site may carry a reader, which writes nothing
- where: `premises.md`
- quote: `what any client of the record reads, and a built site never contains it.`
- where: `` plans/2026-12-21-serge.md › Barathea's premise is reworded: the workshop is beside the record, behind `/s/` ``
- where: `snapshots/workshop.md`
- quote: `the workshop reads the record only as any client does, other repositories' published`

**Because (Jeff, and Claude on the premise):** the line was drawn to keep what's in progress (lenses,
annotations, the draft) out of the record and off the web, and to keep the one origin that writes safe.
A reader with no endpoints, no token and nothing from `drafts/` crosses neither: it draws pages the
site already has. The premise is reworded so "a built site never contains it" means the workshop's
writing and gathering, not its client. The workshop view is retaken with it, since that claim is the
view's too.

## Decision: The record still never links into `s/`, and its pages still run nothing
- where: `plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token`

**Because (Jeff):** "I don't think the record needs to know about `/s/` - at the very most I'd consider
injecting a tiny bit of javascript that added a link at the top or something, but maybe not even that."
The reader is reached by its address. Hello in the workshop, the docs, and whoever shares a link say
where it is. An agent reading the record sees exactly what it sees now.

## Decline: A key on the record's pages that opens the reader, as GitHub's `.` opens its editor
**Because (Claude; Jeff's idea, put off):** it's the nicest way in, and it costs the record its "nothing
runs" line: a page that listens for a key runs a script. An agent wouldn't notice (fetching a page runs
none of its scripts, and a key nobody presses does nothing), so the cost is the line itself, not what
agents get. Kept as a magnet for when the reader has been used.

## Decision: `phoropter build` writes the reader at `s/`, under the site's own path
- where: `ui/vite.config.ts`
- quote: `base: "/s/",`
- where: `published/publishing-the-site.md`
- quote: `- **It works under any path.** Every link is relative`

**Because (Claude):** the same address as the workshop's, so a doc's address copied from one works in the
other (`s/published/guide/`). The client is built today to live at `/s/` on the root, and a published
site is often under a path (`https://example.dev/<repo>/`), so it learns its base from where it's loaded,
and reads pages relative to the site's root, not the origin's. About 2 MB, mostly mermaid and the code
highlighting, loaded only by whoever opens it.

## Decision: Every build carries the reader, and `--no-reader` leaves it out
**Because (Jeff: "Fallback is good"):** the docs are the way in, and a way in that has to be asked for is
mostly missing; 2 MB is small beside most published sites' images. Jeff, on CI: "it could just be tagged
releases or on a branch - nothing to do about this now, though." When a site is built is the
repository's workflow, not the build's.

## Decision: Every reader address is a page of its own, which says without scripts which record page it draws
- where: `published/reading-the-site.md`

**Because (Claude, from Jeff's note: "this is agent facing stuff. Make sure you are pushing back if it
needs it"):** the record not linking the reader costs an agent nothing, but the reverse does. A reader
link gets shared (`s/published/guide/`), and an agent handed one fetches a page whose content is drawn by
a script it never runs: an empty shell, with the doc nowhere in it. So each reader address the build
writes is a page that, before any script, names the record page it draws, with `rel="canonical"` and a
plain link ("This is `published/guide/`, read in the reader; the page itself is here"). An agent, or
anyone without scripts, follows it to the record, and nothing is hidden from either. It also answers a
static host: GitHub Pages has no fallback for an address that isn't a file, so a reader address that
isn't written as a page is a 404 there. The build writes one for the index and each doc, published
pages and phoropter's own included.

## Decision: The client is the reader when the page carries no workshop token
- where: `ui/src/app/token.ts`
- quote: `` const token = document.querySelector<HTMLMetaElement>('meta[name="phoropter-workshop"]')?.content ?? ""; ``

**Because (Claude):** the dev server puts the token on the workshop's page, and a built page has none,
so nothing new is configured. Without it the client never calls `/api/`: no hello, no lenses, no notes,
no draft, and settings come from the browser (the theme from the system's, keys the defaults).

## Decision: The reader is the docs: the index as its home, each doc in its frame
- where: `` plans/2026-12-28-tussah.md › With a `docs/index.md`, the docs door shows the index itself ``
- where: `plans/2026-12-28-lisere.md › A doc read alone in the workshop is a frame of its own, without the record's header`

**Because (Jeff: 95% on the docs):** home is the docs door's content alone, with no doors, since the other
three are the workshop's. A doc is read in its frame, nav, "on this page" and pager included, with its
quiet marks. "Explore this doc" and `l` are absent, since they open the trail, which is Explore's half.
A link out of the docs (a plan, a file's page, the repository) opens the record's own page, so the reader
hands anything it doesn't draw to the record. Its bar links the record's home.

## Decline: Code in the reader
**Because (Claude):** a built site has no code: file pages list what's anchored in a file, and the home
links the repository on its forge, nothing per file. The docs don't need code, and Explore will (a stop's
code, a file at a commit). Whether that's a link to the forge at the commit or code the build carries is
Explore's plan.

## Decision: Smoke walks the reader on a built site, under a path
**Because (Claude):** the reader runs only on a static site, so it's checked on one: `phoropter build`
into a scratch folder, served under `/<name>/`, and the walk opens `s/`, reads the index, opens a doc,
follows the pager, and fails on a call to `/api/`.

## Guess: Someone landing on a published site reads the docs in the reader more than on the record's pages
**Disproved if:** a month after a site carries it, the people Jeff hears from read docs on the record's
pages and never mention the reader.

## Guess: Nothing in the docs' half needs the workshop's endpoints
**Disproved if:** the reader needs a fetch to `/api/` for something a doc shows, or draws a doc
differently from the workshop for want of one.
