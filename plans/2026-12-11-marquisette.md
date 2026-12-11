---
base: c461ee6
---

# The open guesses, audited

The home page lists 29 open guesses. Two are from today (kersey's and ikat's) and too new
to audit. Of the rest, this plan restates the ones that can be answered now, measured or
from Jeff, each anchored at the original, as the guide says. Its as-built gives the
verdicts, and since lisle, each answer reaches its original. Guesses that wait on
something that hasn't happened stay open and aren't restated. Restating a guess is worth
it even to answer `not tested` when there's something to say about why.

The evidence from outside this repository is software-center: 22 plans and 21 as-builts
in its first four days. Its agent was Claude in Jeff's sessions, carrying his answers
from elsewhere, and "in on the joke" (Jeff). It filed issues here. So it isn't a
stranger's test. Jeff thinks that's the useful kind for now, since an agent that knows
what the format is for criticises it, and he cares more about whether developers, human
and AI, feel the work is done for them, not to them, than about clean results.

Jeff's trials, on Windows and in a devcontainer, with Claude and with a GPT model, were
mostly technical: getting the indexers running, `init`, the first draft. Both took some
iterations and ended smooth. That answers chiffon's guess. The finer guesses about
`doctor`, the README and a newcomer's first steps need more detail than "some
iterations", so they stay open.

What this audit found for next work isn't this plan's:

- `check` says `found` for a quote that matches more than once. My crepe plan has one.
- An entry anchor has to spell its entry's title exactly, backticks included. A heading
  path ignores formatting. `check` caught it in this draft.
- The guide doesn't say how to correct a wrong answer: restate the guess and answer it
  again. Software-center's linsey re-asked jaconet's guess for lack of it. Nor does it
  say a guess anchored at several earlier guesses joins them all (Jeff's "subsume").
- A Guesses page, every guess as a stream: the original, its restatements, each answer
  in order. It would be history, not a backlog.
- A shelf seed listing each time an agent bent the format (software-center's erratum as
  a `Changed:`, its `## Not done:`), so that if those instances form a constellation, it
  shows. Nothing is proposed yet.
- Software-center checks its guides' quotes with its own `Check.cs`. Talk it through.
- The lens round. Its first experiment is a NATS-to-Kafka lens of code spans in
  software-center.

## Guess: A binary from `go install …@latest` prints a version someone can report
- where: ``plans/2026-12-08-georgette.md › A binary from `go install …@latest` prints a version someone can report``

**Because (Claude, measured):** installed from the module proxy into a scratch directory
on 2026-12-11, `phoropter version` printed `phoropter version
v0.0.0-20261211153845-3d252b053db0`. That's a pseudo-version naming the commit. It will
be answered `held`.

## Guess: An agent running `affected` before editing finds an entry grep would have missed
- where: ``plans/2026-11-20-chambray.md › An agent running `affected` before editing finds an entry grep would have missed``

**Because (Claude, measured):** I ran `affected` on the nine files this week's work
edited and compared the plan files it named with `grep -l <file> plans/`. On four of
them (`main.go`, `site.go`, `render.go`, `serve.go`), it found plans grep missed: poplin
and its as-built, dupioni, and sateen. All four come from symbol anchors, which never
spell the file's path. It will be answered `held`. Separately, I also skipped `affected`
once, and skimmed 27 entries on `main.go`. Close at hand isn't the same as arriving with
the edit. That's for the conversation about where plans meet the code, not this guess.

## Guess: Quote search is enough for anchors that aren't SCIP symbols
- where: `plans/2026-10-30-gimlet.md › Quote search is enough for anchors that aren't SCIP symbols`

**Because (Claude, measured):** it's disproved if a quote matches more than once in its
file. In a site built on 2026-12-11, 1 of the 312 quotes in `plans/` does: crepe's
`url := servingURL(root)`, at two or three lines of `main.go`. The page lists every
line, so a reader sees it's ambiguous, but not which line was meant. `check` reported it
under `found`, and nobody noticed. It will be answered `partly disproved`: rare and
visible, but not caught.

## Guess: Once phoropter-tui reads these, none of the closed gaps need prose or class names
- where: `plans/2026-10-30-selvage.md › Once phoropter-tui reads these, none of the closed gaps need prose or class names`

**Because (phoropter-tui, measured):** osier's as-built answered this `partly disproved`
at selvage's head. One gap, line numbers inside `code`, was still open, and osier's work
removed them. The TUI's ledger then recorded `held` at `1a83dbc`, and
`TestSelvageGapsStayClosed` keeps it so. The ledger isn't a plan, so phoropter never
read that verdict. It will be answered `held`, citing the test. Since lisle, that makes
selvage's stream read `not tested`, `partly disproved`, `held`.

## Guess: The TUI stays an outside reader inside this repository
- where: `plans/2026-10-31-dowlas.md › The TUI stays an outside reader inside this repository`

**Because (Claude, measured):** a test in `tui/app/` fails the build if any TUI package
imports phoropter's own, and it passes. No gap in the ledger was closed by a TUI change
alone. It will be answered `held`.

## Guess: A request to revisit gets a draft back without being asked twice
- where: `plans/2026-10-31-tarlatan.md › A request to revisit gets a draft back without being asked twice`

**Because (Jeff and Claude):** no note on a landed plan has sat in `drafts/` unraised,
"not that I know of" (Jeff), and every session here starts with CLAUDE.md's check. That's
evidence nothing was missed, not that a note was ever raised. Jeff called it a workflow
question and is keeping a note of it. It will be answered `held`, saying how thin that
is.

## Guess: Jeff will read a draft on the page, and annotate it beside it
- where: `plans/2026-10-31-loden.md › Jeff will read a draft on the page, and annotate it beside it`

**Because (Jeff):** "Almost always in the TUI." He annotates there too. Looking at the
page again for this audit, he found a few things it surfaces more cleanly than the TUI,
and that may be its own round. It will be answered `disproved`, keeping what loden said
to keep if it was: the one-draft rule, the prompt format, and the notes file beside the
draft as the mechanism.

## Guess: Nothing the TUI draws disappears on Ghostty's default theme
- where: `plans/2026-10-31-voile.md › Nothing the TUI draws disappears on Ghostty's default theme`

**Because (Jeff):** he can see every line, border and the header bar, though, in his
words, it's hard to say confidently that there's nothing you aren't seeing. It will be
answered `held`, with that said.

## Guess: A person finds a plan by its title faster than by its name
- where: `plans/2026-10-31-challis.md › A person finds a plan by its title faster than by its name`

**Because (Jeff):** neither. He goes through plans reverse chronologically. The names
are an axis of correlation but mean little to him, and he bets on asking ("why did we do
this this way?") and getting an answer or a lens, not on finding plans by either. The
guess's premise doesn't match how he looks, so it will be answered `not tested`, with
that reason. His idea of marking a plan "the one about…" runs against the premises'
"no tags", which says a lens does that, so it goes to the lens round.

## Guess: annotations.nvim and the TUI can share one notes file
- where: `plans/2026-10-31-batiste.md › annotations.nvim and the TUI can share one notes file`

**Because (Jeff):** he annotates only in the TUI, which he finds easier for navigating
questions, though he likes that the format is shared. With one writer, nothing could
misread the other. It will be answered `not tested`. (The first draft of this plan
assumed he'd annotated in nvim. He hadn't.)

## Guess: Lens plus kind filter answers "why did we…" without grep
- where: `plans/2026-11-01-percale.md › Lens plus kind filter answers "why did we…" without grep`

**Because (Jeff):** definitely not disproved, and mostly not tried. Open guesses are
themselves a lens of a sort, one phoropter generates (Jeff). It will be answered `not
tested`, and the lens round is its test, starting with the NATS-to-Kafka experiment.

## Guess: Someone who has never heard of loom can write a plan and an as-built from the guide alone
- where: `plans/2026-10-30-twill.md › Someone who has never heard of loom can write a plan and an as-built from the guide alone`

**Because (software-center, read by Claude):** mostly in the format: frontmatter, entry
kinds, sources, `revisits:`. But some things fall outside it: a `## Not done:` entry
where the guide says findings go in the opening prose, a `## The order` heading, a
`Changed:` used as an erratum, a draft's voice surviving conversion, and a guess re-asked
because there was no way to correct an answer. None is stated as confusion. The agent
wasn't a newcomer. It will be answered `partly disproved`, weakly, saying so.

## Guess: Looking back happens incrementally, a feature or a defect at a time
- where: `plans/2026-11-19-muslin.md › Looking back happens incrementally, a feature or a defect at a time`

**Because (software-center, read by Claude):** its first plan decided "nothing before
this plan gets a plan". The one look back came when new work touched old code:
calamanco made "the YARP transform came from older demos" a guess, and its as-built
answered it. No batch of explanatory plans appeared. It's four days of evidence, and the
"never came" half can't be ruled out yet. It will be answered `held`, saying how thin.

## Guess: Naming an approach not taken stays sized to the work
- where: `plans/2026-11-19-muslin.md › Naming an approach not taken stays sized to the work`

**Because (software-center, read by Claude):** 21 of its 22 plans name one to five
approaches not taken, and they read as real choices, like jaconet declining its own
identity provider and Keycloak. Small fixes went without a plan, so the strawman half was
never tried. 33 of about 50 declines are "Claude, not asked". The guide's "only for
alternatives someone actually raised" leaves open whether the agent raising one itself
counts. That's worth a look, not a verdict. It will be answered `held`, on the half that
could be tested.

## Guess: On the trial, phoropter serves, indexes and finds its server on Windows
- where: `plans/2026-11-19-chiffon.md › On the trial, phoropter serves, indexes and finds its server on Windows`

**Because (Jeff):** on Windows, an agent got the indexers going, ran `init` and worked
the first draft. It took some iterations and ended smooth. Which failures those
iterations were isn't recorded. It will be answered `held`, on Jeff's report, saying that
much.
