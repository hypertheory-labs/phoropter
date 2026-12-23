---
at: 795b9a2
---

# Housekeeping: the code's condition, what we've chosen to leave for later, and what we're watching

**View (Claude, the second take, the round of 2026-12-23, done while Jeff stayed out at his offer; the first take was after the solid-ground sprint of 2026-12-22; not yet read by Jeff):**
seven plans landed between the rounds (buckskin, grenfell, bunting, lustring, zanella, rateen,
tobine), and they changed the code's condition more than either round did: a build went from 53
seconds to 10, because `--timings` (lustring) made the cost visible and it turned out to be one
question asked of git hundreds of times; an index is reused when the code didn't change
(zanella); and finding and glancing moved into the trail, with the look and weighing gone
(tobine). This round did three things, each a plan. The build's remaining per-item git questions,
when each plan was added and which commits a range holds, are asked once (coutil): 10.6 seconds
to 6.0, the same bytes. The smoke check walks what tobine added, and the doors, and says what it
skipped rather than passing it (eolienne); its first run found a crash nobody had seen, the `a`
key's bring reading a list's cache as a page whenever a focus was up, which was also, almost
certainly, tobine's unexplained failure. And the trail's copy names its root's file (grisaille).
The round's lesson is the first round's, again: the machine found the crash, a person would have.
Read the evidence in order and it's the round: the timing, the walk and what it found, the copy.

Still deferred, each since the round that first left it:
the library's and a text box's keys, outside the key table (since solid-ground; the look's went
with the look); `lenses.tsx`, now 1,485 lines, not yet split (since solid-ground); how Plans and
Code look, for the styling instance (since solid-ground); the build's last per-quote questions,
the commit that removed a quote and a moved quote's other files, 2 seconds each (since this
round); and capitals as keys now shift is free, with `$` for the last column (since this round,
declined by tobine for the keyboard's own question). Done since the first take: the doors walked
by the smoke check (eolienne), the trail's copy pointing at its root (grisaille).

Watching (CLAUDE.md, since 2026-12-23: a guess says how it's checked, a round runs the commands
and asks Jeff the rest at once):
due 2026-12-30, Jeff's to answer: whether he's opened Remotes except to try it (bunting); whether
gathering for a lens reached for the palette (tobine); whether he's held shift expecting the look
(tobine). Open until something happens: the next crash in the trail is the smoke check's to find
(eolienne); an agent handed a session's trail reads its root without asking (grisaille); Jeff
never sees "Only from the workshop's own page." again (rateen); the next slow build is explained
by `--timings` (lustring). Answered this round: an index reused after a commit with no code
(zanella, held); a build under 6 seconds (coutil, disproved by 30 milliseconds).

Read this when someone says "we should do some housekeeping": retake it. The retake replaces
this round's tour with the next one's, keeps every deferral still standing with the round it's
from, says which were done or declined for good, and lists what's watched and when it's due.
Between takes, how far behind this view is counts the plans landed since the last clean-up; at a
session's start, a week since the last take, or a guess come due, is worth one line.

How sure we are: the seams and the speed are measured (44 client tests, Go's tests, the smoke
check against two repositories, the same bytes before and after each build change). The first
take's guess, that a deferral repeated across rounds is a signal worth seeing, has its first
evidence: three deferrals survived to this second take, `lenses.tsx` among them, and seeing them
listed again is what made splitting it the obvious first thing for a round when nothing else in
the client is moving.

Evidence wanted: whether watching guesses here gets them answered, at the round after
2026-12-30; a deferral that survives a third take.

What it's for: a running account of the code's condition, round by round, of what keeps being
put off, and of the guesses we said we'd come back to.

- `plans/2026-12-23-lustring.md`
    The eyes for the build: the table that found grenfell's rename logs and this round's two.
- `internal/site/git.go`
    quote: `func (r *Repo) addedIn(sha string) map[string]addedAt {`
- `plans/2026-12-23-coutil.as-built.md › A build of phoropter's site takes under 6 seconds`
- `` plans/2026-12-23-eolienne.md › A second walk: the preview and `l` into it, `/` in a list and esc, `/` to a search and its preview ``
- `ui/smoke.ts`
    quote: `async function find(browser: Browser): Promise<{ fails: string[]; skipped: string[]; walked: string[] }> {`
    What finding and glancing promise, said as a walk.
- `plans/2026-12-23-eolienne.as-built.md › Its first run found a crash, fixed in this work`
- `ui/src/renderers/session/bring.tsx`
    quote: `// Nothing it can't bring is looked up, not even in the cache: a list's own data is kept under`
- `plans/2026-12-23-grisaille.md › The copy's first line gives the root's file, when it has one`
- `plans/2026-12-22-genappe.md › The library's, the look's and a text box's keys, in this plan`
    Deferred since solid-ground; the look's part ended with tobine.
- `plans/2026-12-22-harrateen.md › A place in a list is one line, a stop: its directory quiet, its name plain, its entries`
    Deferred: the styling of Plans and Code, the styling instance's.
- `` plans/2026-12-23-tobine.md › Capitals and `$` as keys, here ``
- `CLAUDE.md`
    quote: `It also watches`
