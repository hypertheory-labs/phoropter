---
head: 8e1a038
---

# As built: the docs' reader on every built site

As planned, with one change to the plan's own words. A built reader page carries no `<base>`. Each page's asset paths and links are written relative to the page itself, and a meta tag tells the client where `s/` is. The plan's "names the record page it draws" holds only if a tool reading the page as text resolves the link correctly. Most such tools ignore `<base>`, and a link relative to `s/` would have led them one folder too deep. `deno task smoke:reader` passes on phoropter, software-center and help-desk, and the workshop's own smoke passes on all three.

## Chose: A reader page has no `<base>`; everything on it is relative to the page itself
- where: `internal/reader/reader.go`
- quote: `// not to a <base>, since a tool that reads a page as text may not honour one: the assets, the canonical`
- where: `ui/src/app/reader.ts`
- quote: `const readerHere = meta("phoropter-reader");`

**Because (Claude):** the first build used `<base href="../../">`. A browser resolved its links correctly, but `curl` plus a converter resolved `../published/check/` against the page's own address and reached nothing. Jeff's L31 note asked for pushback where agents are concerned, and this is where it was needed. The client finds the site's root from the meta tag; the workshop's page has none, so its root is the origin's.

## Chose: The workshop's page keeps a `<base href="/s/">`, and only the build's assets are relative
- where: `internal/workshop/app.go`
- quote: `` meta := `<base href="/s/">` + "\n    " + `<meta name="phoropter-workshop" content="` + html.EscapeString(w.Token) + `">` ``
- where: `ui/vite.config.ts`
- quote: `base: command === "build" ? "./" : "/s/",`

**Because (Claude):** one build serves both. The workshop is only ever read in a browser, at the origin's root, so a `<base>` is enough there. `deno task dev` keeps its absolute `/s/`.

## Chose: The reader's calls are stopped where they start, not refused on the way out
- where: `ui/src/renderers/lenses/notes.tsx`
- quote: `// The reader (aerophane) has no lenses and no focus, and asks the workshop for neither.`
- where: `ui/src/app/api.ts`
- quote: `if (reading && site === "local" && path === "draft/")`

**Because (Claude):** the first walk found `/api/sites`, `/api/lenses` and `draft/` asked for on every page. The keys provider and the record's bar ask for them wherever they're drawn. Each now answers empty in the reader: no other sites, no lenses or focus, no draft. Settings live in the browser's storage. The fetch wrapper doesn't refuse them, because then smoke couldn't see a new call, and the plan's guess that the docs need no endpoint couldn't be disproved.

## Chose: `guides/` is a doc address too, and the reader's home answers enter itself
- where: `ui/src/app/reader.ts`
- quote: `export const readerDraws = (path: string) => path === "" ||`
- where: `ui/src/renderers/session/home.tsx`
- quote: `/** The reader's home: the docs door's content alone, and a way to the record. Enter opens the doc`

**Because (Claude):** software-center's index links "About these pages" at `guides/readme/`, the docs' older folder name, and the first walk handed it to the record. On the workshop's home, the doors' own keys handle enter. The reader has no doors, so its home takes enter itself.

## Chose: A reader page is written for each doc in the nav, and only those
- where: `internal/site/docnav.go`
- quote: `// ReaderPages: every page the reader on a built site draws, home first.`

**Because (Claude):** those are the addresses the reader is reached at. A published page the index doesn't link can still be drawn after following a link to it, but reloading it on a host with no fallback is a 404. That's a small gap, and it closes if such pages turn out to be read.

## Changed: The smoke checks share a way to find Chrome
- where: `ui/smoke-chrome.ts`
- quote: `export async function findChrome(): Promise<string | undefined> {`

**Because (Claude):** `smoke-reader.ts` needs the same headless Chrome as `smoke.ts`, and importing `smoke.ts` would have run it.

## Changed: The workshop view's retake fixes its reference to the tour
- where: `snapshots/workshop.md`
- quote: `` - `published/the-workshop.md` ``

**Because (Claude):** it still pointed at `docs/the-workshop.md`, which moved to `published/` in damassin. Found while retaking it for the reader.
