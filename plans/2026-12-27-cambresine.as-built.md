---
head: fd01637
---

# As built: what phoropter is, a doc for someone new

As planned. `docs/what-phoropter-is.md` is about ten minutes' reading in six sections: the idea, a
person and an agent, the record and its alarms, where you meet it day to day, what it isn't, and
where to go next, with one diagram. The README links it above its link to the site, and the guide's
opening links it on phoropter's published site. Each passage that claims something about phoropter
is grounded below; the sections' teaching and the four "isn't"s that are stances rather than code
rest on the premises and plans named.

## Answered: Someone new can say what phoropter is for after reading it alone
**Verdict:** held, by Claude's reading; Jeff's to judge. A fresh agent given only the doc explained,
in its own words and correctly, what a plan is and when it's written, why the record points at the
product and never back (copies don't dangle; changes can be traced to the decisions they touch), and
what drift tells you (retake it if it's still asked about, delete it if not). Its first day: hello,
then a file it's about to change, then the guide. It asked five things the doc hadn't said: what a
retake involves, how drift is counted, what a lens is, what "guesses whose time has come" meant, and
what a fallback is. The doc now says each (`fd01637`); how anchors are written it left to the guide,
as it should.

## Answered: Writing a doc fresh and grounding it afterwards is no harder than transcribing one was
**Verdict:** held. Grounding took one sitting, and every claim found an entry or code that already
said it; none turned out to be a decision made in the writing. The one place writing came close to
deciding was "not coverage", which rests on burlap's understanding and the premise in CLAUDE.md,
older than any plan that says it in those words.

## Chose: The doc says a plan is written before the work, committed first, and frozen after
- where: `docs/what-phoropter-is.md › The idea`
- quote: `The plan is committed before the work, and once its work lands it
never changes.`
- where: `plans/2026-12-26-homespun.md › Plans before the work, never edited after, with names no repository has used`
- where: `plans/2026-12-26-homespun.md › Changing our mind about a landed plan is a revisit`

**Because (Claude):** homespun, how we work here.

## Chose: The doc says every decision sits beside its code, then and now
- where: `docs/what-phoropter-is.md › The idea`
- quote: `as it was when the plan was written and as it is now`
- where: `plans/2026-10-30-marl.md › A plan's anchors are also shown at its as-built's head`
- where: `plans/2026-12-24-mulmul.md › A missing file says what the timeline knows: not made yet, gone since, or just not there`

**Because (Claude):** an anchor resolves at the plan's base and at the generated commit.

## Chose: The doc says the as-built settles where the work departed and which guesses held
- where: `docs/what-phoropter-is.md › The idea`
- quote: `After the work comes the as-built`
- where: `published/guide.md › Working with plans › 4. Write the as-built`
- where: `plans/2026-12-14-sarsenet.md › Write the as-built when the work lands`

**Because (Claude):** the guide's step 4.

## Chose: The doc says a draft's questions carry fallbacks, and silence means proceed
- where: `docs/what-phoropter-is.md › A person and an agent, reading the same pages`
- quote: `silence means proceed`
- where: `plans/2026-12-26-homespun.md › A draft goes up when the understanding is thin, and silence means proceed`

**Because (Claude):** homespun.

## Chose: The doc says the pages are the API both readers read
- where: `docs/what-phoropter-is.md › A person and an agent, reading the same pages`
- quote: `There's no separate API`
- where: `plans/2026-10-30-gimlet.md › The HTML is the API`

**Because (Claude):** gimlet, from the start.

## Chose: The doc says the record points at the product and never back
- where: `docs/what-phoropter-is.md › The record, and its alarms`
- quote: `The product never points back`
- where: `published/guide.md › Working with plans › Product and record`
- where: `plans/2026-12-27-kasuri.md › A doc is product: any file a person writes for readers, anywhere, holding no anchors`

**Because (Claude):** bombazine's premise, as the guide states it, widened to docs by kasuri.

## Chose: The doc says `affected` lists the entries a change touches
- where: `docs/what-phoropter-is.md › The record, and its alarms`
- quote: `` `phoropter affected` takes a change ``
- where: `` plans/2026-11-20-chambray.md › `--since <ref>` lists the entries a change touches ``

**Because (Claude):** chambray.

## Chose: The doc says a view is an alarm, behind by the entries landed since that touch it
- where: `docs/what-phoropter-is.md › The record, and its alarms`
- quote: `that's how far behind it is`
- where: `plans/2026-12-26-camlet.md › A view is something you'd want an alarm on, and explanation lives elsewhere`
- where: `` plans/2026-12-11-tabby.md › A snapshot's page lists what's landed since `at:`, and says nothing about it ``

**Because (Claude):** camlet's predicate; tabby's count.

## Chose: The doc says a plan grounds a doc passage by passage
- where: `docs/what-phoropter-is.md › The record, and its alarms`
- quote: `A plan grounds a doc passage by passage`
- where: `plans/2026-12-27-kasuri.md › A plan grounds a doc: each entry anchors at a passage and at what makes it true`

**Because (Claude):** kasuri; this as-built is the example.

## Chose: The doc says hello writes nothing and says what's come due, noticing without policing
- where: `docs/what-phoropter-is.md › Where you meet it, day to day`
- quote: `It notices; it doesn't police.`
- where: `` plans/2026-12-26-vicuna.md › `phoropter hello` is the first thing run in a session, by an agent or a person ``
- where: `plans/2026-12-26-kasha.md › Redecorating is listed only when it touches a file an entry is anchored in`
- where: `hello.go`
- quote: `func comeDue(s *site.Site, root, url string, now time.Time) []string {`

**Because (Claude):** vicuna and kasha; Jeff: "i don't want you to be a cop."

## Chose: The doc says the workshop writes only drafts and settings, and the record runs no scripts
- where: `docs/what-phoropter-is.md › Where you meet it, day to day`
- quote: `The site itself, the
record, runs no scripts at all.`
- where: `plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token`
- where: `internal/workshop/app.go`
- quote: `const CSPRecord = "script-src 'none'; form-action 'none'; frame-src 'none'"`

**Because (Claude):** serge's line.

## Chose: The doc says it isn't a gate, a cop, or coverage
- where: `docs/what-phoropter-is.md › What it isn't`
- quote: `Nothing blocks a merge.`
- where: `plans/2026-12-26-homespun.md › Unplanned work on anchored ground gets one friendly line`
- where: `plans/2026-10-30-burlap.md › What moved is our understanding, not the world or the code`

**Because (Claude):** no command fails a merge (`check` fails a plan's anchors, not a change);
homespun's friendly line; burlap's understanding. "Not a replacement for talking" is a stance, kept
as the doc's own.
