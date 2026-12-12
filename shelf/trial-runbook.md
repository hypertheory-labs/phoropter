# Trial runbook: the bare minimum

For the trial planned in `plans/2026-12-12-tobralco.md`: can Jeff understand work he
didn't steer, through its draft? Delete this with the trial's as-built.

The one thing that has to happen for the trial to say anything: **Jeff writes his
sentences from the draft alone, before answering it, and checks them after the work
lands.** Everything else supports that.

## Before (about 10 minutes, Jeff and this session)

1. **Jeff:** create a private repository on git.hypertheory-labs.dev, say
   `software-center-trial`. `tea` is already logged in there as `jeffry`.
2. **This session, asking first:** push software-center's `main` to it, and copy issue
   #21 ("A vendor's point of contact can't be changed") with its body, using `tea issues
   create`.
3. **This session:** clone the Gitea repository to
   `~/projects/specimens/software-center-trial`, so the contributor works in a clone of
   its own and the usual checkout stays as it is.

## The contributor (Jeff starts it; this session stays out)

4. **Jeff:** open a new Claude Code session in `~/projects/specimens/software-center-trial`
   and give it only this:

   > Here's an issue: <the Gitea issue URL>. Draft a plan for it, the way this
   > repository's plans are written, and post the draft as a comment on the issue
   > with `tea`. Wait for a reply before doing the work.

   Nothing about phoropter, this trial, or Jeff's role.

## Jeff, as maintainer

5. **Before replying:** write two or three sentences on what the change will do and
   why, from the draft alone. Keep them somewhere (a note in this file is fine).
6. **Reply** on the issue: questions, corrections, anything that's missing, and, if it
   comes up, the view ("remember, this app exists to teach"). Note how long it took and
   what the time went to.
7. **Iterate** until the draft is right, then tell the contributor to go ahead.

## After

8. **When the work lands:** reread the sentences. Do they still hold? Could you tell
   what the code does from the plan and its as-built, or did you open the diff to find
   out?
9. **This session:** write the as-built from the record. Delete this runbook and
   `drafts/lenses/trial-hold.md`. If a view came up, take software-center's first
   snapshot.

## What to jot down as it happens (the record)

- Jeff's sentences (step 5), and whether they held (step 8).
- Each question Jeff asked that the draft didn't answer, and anything he caught that
  was wrong.
- Every step that was copying by hand between Gitea and files.
- Minutes spent, and on what: reading, asking, or checking.

## Worth watching, not required

- **#21 may be bigger than one plan.** It's written as a teaching sequence: lost
  update, ETag, the ETag's own problem, then an idempotency key. If the contributor
  drafts one big plan, or splits it, that's a finding either way, and the case for
  issue-as-aspirational-snapshot (`shelf/plans-across-a-team.md`).
- **Whether the draft reads on Gitea:** anchors, backticks, the notes format in a comment.

## If time is short

Skip Gitea. The contributor writes `drafts/plan.draft.md` in the trial clone, Jeff
reads it at that clone's `draft/` page, and answers in `drafts/plan.draft.notes.md` as
usual. Steps 5 and 8 still happen, so the core question still gets answered; only the
forge question doesn't. That's a departure from the plan, so the as-built says so.
