# Seed: reading the ground — derived edges, hot spots, and on-demand questions

From a long Saturday conversation, 2026-12-12, all after jersey and cheviot. Several
ideas that turned out to be one: plans and snapshots give the code a layer of reasons,
and questions about that layer are what git and code metrics can't answer. Always on
demand, always entries rather than scores (Jeff: no speed limits, no cops).

**Questions only reasons can answer** (Jeff's "precomputed, algorithmic lenses", made
on-demand). The argument is always a scope: a file, a directory, a `--since` range, or
a lens's or snapshot's evidence. The question is the verb; the output is a lens, like
`affected`. Candidates:
- *Who decided here:* the mix of "(Claude, not asked)" and asked or Jeff's decisions per
  place. Jeff's reading: not asked is mostly mechanism, asked is mostly policy; a module
  where both pile up mixes them. 196 of 319 code-anchored entries here are not asked.
  An unasked decision that reads like policy is one Jeff should have been asked about.
- *What did we rule out here:* declines. Only one decline is anchored at code today.
- *What bets ride on this:* open guesses at a place.
- *What went beyond the plan:* the diff of a plan's commits (`Plan:` trailers) against
  its anchors. Undeclared change. The first reader of the trailers.
- *Which reasons are tangled here:* many plans with unrelated topics at one place.

**Derived edges, never declared** (Jeff distrusts a plan listing its snapshots). Every
edge carries its reason, because a person judges it, and a graph view is only useful
if each bubble says why it's there ("what does *this* have to do with that?"). Three
kinds between a plan and a view:
- *in:* anchors at its evidence or what its evidence entries stand on (cheviot does it);
- *near:* the same file or package as its evidence, other lines; nothing derives it yet.
  This is "the plan seems to extend the view", and the one place a person annotates;
- *none.*
A plan's page should list the views it reaches (derived), and a PR's checklist of views
to look at is generated, not written.

**Hot spots since `at:`** on a snapshot's page, as facts with commits and trailers:
entries that touch it (exists); evidence that changed (with traces); near activity; and
probe hits. A *probe* is how a global claim gets checked mechanically: the writing view
would name write calls, and a diff adding `os.WriteFile` anywhere is a hit (Jeff: "uh,
you just wrote a file"). Needs a format line, so a plan and a guide change. Empty lists
say "quiet". Writing was quiet on 2026-12-12: 14 commits since `ff72c2c`, no new writes.
The retake is the human-in-the-loop moment; nothing nags in between.

**Snapshots worth taking here**, as "(Claude, from the plans, not yet read by Jeff)",
one at a time, Jeff signing by retake: the public API (global); facts, not verdicts
(global; first, since the ideas above test it hardest); how a plan points at code
(local; retake after Roslyn); who reads the pages (global).

**A correction to carry:** phoropter's plans have 26 symbol anchors (12 plans, Nov 19–21,
none since), not zero; all 26 symbols still exist, 9 with drifted quotes falling back to
the declaration. They held up when used. That favors "Claude just doesn't reach for
them" over "they add little", and makes the Roslyn measurement in software-center
matter more.

Jeff, 2026-12-13: of "snapshots worth taking" above, "how a plan points at code" is now
`snapshots/pointing-at-code.md`, with the symbol-anchor correction in it.
