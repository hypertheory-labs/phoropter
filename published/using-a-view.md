# How do we use a view?

A view is what the pair thinks now about one facet of the code, kept as a snapshot in
`snapshots/` ([the guide](guide.md) says what one is and how to write it). This is what to do with
one once it's there.

## Start a change from it

Before a draft, read the views it will work under, or take
one if there isn't one. "Move this app from ngrx/store to ngrx/signals" starts with a
snapshot of state management as it is, and the draft's opening says what it changes
relative to that view. In a repository that was just `init`ed, that snapshot is read
from the code, and its source says so.

## Answer a draft with it

A reader of a draft who says "look at how this affects how
we handle auth" can say it with a snapshot: point at one that exists, or take one with
their own name as its source. The draft answers by anchoring at it, `where:
snapshots/auth.md` with a quote from the view, and weighing it; once the plan lands, the
snapshot lists it. Citing a snapshot is testimony of what a plan weighed, not a tag,
and a plan that cites none is missing nothing. `phoropter check` on a draft says when an
anchor reaches a snapshot ("a snapshot rests on this"), and so does the draft's page.
Whether a view is needed that doesn't exist yet is still a person's call.

## Review against it

The views a plan reaches are a review's scope, and their sources
say who to ask. The question for each is bounded: did this move the view, and does the
plan say so?

## Retake it

After plans land under a view, read its page against the view, and
rewrite the file: we moved on, and here's what we think now; or we strayed. The retake
is where understanding catches up with the work. Only the latest is the view; git keeps
the earlier ones, and the page lists them. When a plan explains code a snapshot cites,
the retake can cite the entry instead, since the entry carries the reason. A plan that
showed something nobody had a view on is a reason to take a new snapshot.

## Delete it only when the topic stops mattering, or it graduates

Changing your mind
is always a retake, even to "we don't do this anymore." Deleting a snapshot says only
that the topic isn't one you keep a view on, or that a doc holds it now.

## Grow larger views from smaller ones

A snapshot's evidence can be another snapshot,
and its page links to it with its view. A view over several topics ("how we think about
user experience") is a snapshot citing theirs, taken when the shape is there, not
written first.

## Graduate it into a doc

When a view is settled enough to teach, a plan graduates
it: an entry anchored at the snapshot says why it's settled (usually the trials it rests
on, and what's no longer against it), and `where (new): docs/<name>.md` names the
doc. The plan's work writes the doc and deletes the snapshot in the same commit, so
the view's history ends saying where it went.
