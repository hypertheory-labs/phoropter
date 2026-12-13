# Seed: plans across a team — issues, parallel plans, and intent on trunk

From the same Saturday, 2026-12-12, after the trial plan (tobralco). Untested: one
pair, one repository, no branches. The first evidence would come after the trial, with
more than one person or contributor session.

**Working state lives outside git; claims about the system live in it** (Jeff). Issues
are a team's conversation and lenses are one person's reading: neither belongs in
history. A forge is transport, never phoropter's substrate.

**A big issue is an aspirational snapshot** (Jeff: "goosebumps"). The direction is
taken first as a view ("signing in that fails ends on our own page, never an
exception"). Each step is a plan that lands whole: the distributed-transaction rule,
applied to the breakdown. Progress is the view's "Since" list, derived, never a
checklist. Done is a retake in the present tense, and the issue closes pointing at it.
Stacked PRs are the transport: one plan per PR, the plan's commit first.

**#38 is the worked example** ("If signing in fails, you get an exception and not a
page"). Three plans: MockOAuth2 config (adds `olga`: the failing test), the Angular page
(harmless alone), then the BFF's `OnRemoteFailure` (closes the loop). Reverse the last
two and the system is broken between merges. The BFF and Angular plans share no files;
they're coupled through the view, and the contract (the page's route) can live in the
view, quoted by both. Coupling seen before code, where git's temporal coupling only
sees it after. Afterwards, predicted coupling can be compared with what git saw:
unpredicted co-change is undeclared coupling.

**Parallel plans.** Someone else's plan is your lens while it's in flight, and "already
here" once it lands. Order can be written as an anchor at the other plan's entry; until
that plan lands, the anchor doesn't resolve, and that's the blocking fact.

**Two approvals.** Approving a plan (intent) is its landing on trunk before the work.
Accepting the as-built (understanding) is the review: the as-built read against the
plan and the views it touched, with the diff as the check that it isn't lying. Work in
progress is a plan on trunk with no as-built, which phoropter can derive today.
*Stalled* is derived too: no commits carrying its `Plan:` trailer for a while. It only
matters when your anchors land in or near it (Jeff: "maybe it isn't a problem"), and
"has there been any movement?" is a question asked when wanted.

**Intent on trunk is what makes trunk-based development easier** (Jeff). TBD's hard
part is integrating intent, not code. A plan without an as-built is a feature flag for
intent.

**Worktrees, not branch switching, for a blocked plan.** `drafts/` is gitignored, so it
follows a branch switch; a worktree has its own, and phoropter finds a worktree's root
(it accepts `.git` as a file). One draft per line of work is loden's WIP limit, kept.
Parked drafts are a fact the home page could list.

## After the trial (2026-12-12, tobralco)

- **Jeff's Guess: "developers", not AI developers and human developers.** Telling them
  apart matters in some places, but not in this process. #42 could go to another agent in
  a worktree just as well as to a person: answer its questions and say "have at it". The
  trial is one case for it. The same draft, notes, stated understanding and as-built
  worked with a contributor Jeff never steered.
- **Where notes live when the conversation is on a forge.** The guide's dissolve step
  deletes `drafts/plan.draft.notes.md` beside the draft. On #21 the notes only ever
  existed as a comment, so there was nothing to delete, and it worked fine. The
  contributor raised it: either the guide says notes can live where the conversation
  is (a comment, at a linked draft), or the notes come down beside the draft. A
  phoropter plan, when it comes up again.
- **Subtle or plain.** The contributor saved a memory to "say plainly when an issue is
  older than our current thinking", after Jeff said the first draft was too subtle.
  But the subtle version is the one Jeff praised as the bookshop move. Which one Jeff
  wants is worth settling, because a memory makes it stick.

Jeff, 2026-12-13, turning the shelf: let it ripen. Lots to think about, and it should be
tested in more trials before it becomes a view. `snapshots/across-people.md` took the
part one trial supports.
