---
base: 7c6cecb
---

# Small things a day of phoropter-ui asked of views

Issue #19 gathered what phoropter-ui found after a day of reading phoropter's views, and
#17 asked for a rel. Each ask here is small, an addition, and stands alone. #19's larger
asks (dropping lenses, and a contract for what's in `drafts/`) are a separate plan,
because they change what phoropter is for.

## Decision: An earlier take carries its title
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/history().``
- quote: `sn.Earlier = append(sn.Earlier, SnapshotVersion{SHA: c[0], Short: repo.Short(c[0]), Date: c[1], View: old.View, ViewSource: old.ViewSource})`

**Because (phoropter-ui, then Claude):** the title is where a view's claim lives now, and a
retake often changes it. phoropter-ui wants to show a view's stops, "how our thinking
evolves" (Jeff), and each stop's title is its headline. Each `earlier` item gets a
`title`, read from the file at that commit.

## Decision: An Against is marked, with its text
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``
- quote: `note = fmt.Sprintf(`
- where: `guide.md › Snapshots › Writing one`
- quote: `- **Against:** a note under a piece of evidence, starting `

**Because (phoropter-ui, then Claude):** the app wants to list a view's Againsts and start a
session from one, without reading prose for a word. An evidence item whose note has a line
starting "Against" (which includes "Against, maybe:") gets an `against` property holding
the text from that line to the note's end. Views write it as the note's last paragraph,
and it isn't always the first line: software-center's auth view has a sentence before it.

## Decision: The home's count and a view's "since" are pinned together by a test
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/since().``

**Because (Claude, not asked):** #19 saw 4 on a view's page and 3 on the home. Both read
the same list (`sn.Since`), and at phoropter-ui's 2cd1589 they agree, built and served
(8, 1 and 5). It wasn't reproduced. It may have been an older binary. A test that builds
a view with an as-built entry since its take, and checks both pages say the same number,
keeps it that way.

## Decision: `check` says how far behind a view is, when a draft's anchor reaches it
- where: `internal/site/plancheck.go`
- quote: `a snapshot rests on this: %s (%s, %s): %s\n`

**Because (phoropter-ui, then Claude):** drafts there already open with the views they
stand on and how far behind each is, worked out by hand. The line adds where the view was
taken and how many entries have landed since: "taken at `abc1234`, 4 entries since". It's
a fact for the draft to weigh, not a verdict.

## Decision: The header's views link is `rel="views"`, a profile rel
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/layout().``
- quote: `<a class="views-link" href="%s">views</a>%s%s</span>`

**Because (Claude, offered a choice in #17):** a hypermedia client builds its navigation
from rels, and this link had none. `index` would match the other lists, but a rel of its
own lets a client tell views from plans and guesses. It's an addition. The class stays.

## Decline: `index` for the views link
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/layout().``

**Because (Claude, not asked):** on the home page, `index` already means "one of the full
lists" under Everything, listed. The header link is the way to the views from every page,
which is a different job.

## Decision: The guide says a later plan can answer many guesses at once
- where: `guide.md › 6. When an earlier plan's ground is wrong, revisit it`
- quote: `To answer a guess from an earlier plan, restate it as a`

**Because (phoropter-ui's tell, then Claude):** its plan pique restated twelve guesses that
use had settled, each anchored where it was made, and answered them in its as-built.
phoropter's pages then read the originals as answered, and its open guesses went from 38 to
26. A sweep like that is the way a project catches up on guesses, and the guide should
say so.

## Guess: phoropter-ui uses the titles and the Againsts without reading past the profile
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/SnapshotPage().``

**Disproved if:** phoropter-ui's next work on a view's stops or its Againsts still parses
the note's prose, or asks for something more.
