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
