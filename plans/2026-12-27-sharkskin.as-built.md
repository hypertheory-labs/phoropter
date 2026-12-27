---
head: 16aed7c
---

# As built: the record's home faces outward

As planned, with two things moved off the home rather than dropped. The home opens with `docs/index.md`
up to its first `##` heading, "Read the rest" after it, or with the README's opening; then "Start
here", the docs each with its first sentence (the repository's own, then "What phoropter is" and
"Using phoropter"); then "Decided lately"; then "Everything, listed" as one row of links, each list's
description in its link's title, beside the one sentence on what the site is. software-center's
`docs/index.md` is the first, written and grounded there by surah. The Go tests (a new one for
`docs/index.md` and the docs' order), the client's 53 and the smoke check on both repositories pass.

## Changed: How far behind each view is moved from the home to `snapshots/`, and the workshop reads it there
- where: `internal/site/snapshot.go`
- quote: `` since := `<data itemprop="sinceCount" value="0">nothing added since</data> touches it` ``
- where: `ui/src/lens/views.ts`
- quote: `(list.data?.page.main ? items(list.data.page.main, "snapshot") : []).map((`

**Because (Claude, found building it):** the workshop's views list and its lens readers took each
view's count from the home's Views section, which this plan takes away. The views list is where the
count belongs; it now says zero too, so a reader can tell "nothing since" from a site that doesn't
count.

## Changed: Open guesses moved from the home to `guesses/`, in an Open section
- where: `internal/site/render.go`
- quote: `func openGuesses(s *Site, here string) string {`
- where: `ui/src/renderers/session/gathering.tsx`
- quote: `const open = useQuery(pageQuery(ctx.site, "guesses/"));`

**Because (Claude; the smoke check caught it):** the workshop's Questions and its palette read the
open guesses from the home. With them gone, Questions was empty; they're on `guesses/` now, which the
home links, and both readers resolve their links from there.

## Chose: software-center's front page is its own plan there
- cites: `https://github.com/hypertheory-labs/software-center/blob/726689aa1b9f4d5c50256df27997d4a8d324cdf7/plans/2026-12-27-surah.md`

**Because (Claude):** a doc is grounded where it lives. Surah's as-built grounds its claims at nine
places; writing it caught one wrong sentence ("nothing is shared but messages", which the README's
own diagram contradicts). software-center keeps more docs in `notes/`, which phoropter doesn't look
in; its front page links them, and where else phoropter should look is the config question.

The guess, that someone arriving at a published site finds a doc before the views, is Jeff's to
answer once both sites are published.
