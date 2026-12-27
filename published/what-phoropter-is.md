# What phoropter is

You've landed in a repository that keeps its reasons. Maybe a teammate ran `phoropter init`, or you
followed a link to a published site. This page says what you're looking at, and what's in it for you.

## The idea

Code shows what was done. It doesn't show why, and the why is what you need when you change it.

So before a piece of work, whoever does it writes a short plan: what they decided, what they turned
down, and what they're guessing, each with its reason and where the reason came from. Each entry
points at the code it's about. The plan is committed before the work, and once its work lands it
never changes. If an earlier plan turns out to be wrong, a new plan revisits it, and both stay.

Phoropter reads those plans and turns the repository into a site where every decision sits beside
its code, as it was when the plan was written and as it is now. Open a file and you see every entry
that points into it. Open an entry and you see the code it was about, then and now, and whether that
code has moved.

```mermaid
flowchart LR
    P[a plan:<br/>decided, declined, guessed] --> W[the work]
    W --> A[the as-built:<br/>what actually happened]
    P -.points at.-> C[the code]
    A -.points at.-> C
    C --> S[the site: each decision<br/>beside its code, then and now]
```

After the work comes the as-built, a second short file: where the work departed from the plan and
why, and which guesses held. Plans are cheap to write, but they're written before anyone knows how
the work will go, and the as-built is where that gets settled honestly.

## A person and an agent, reading the same pages

Phoropter assumes you work with an agent. Plans are usually drafted together: one of you writes a
draft, the other argues with it, and when you're both confident it becomes the plan. Each question in a
draft says what happens if nobody answers it, and silence means proceed, so a draft never waits on a
form being filled in.

The site is built for both readers at once. Every page is plain HTML, and what a page is about is in
its markup, which an agent reads directly. There's no separate API and no summary written for one
reader and hidden from the other, so when you and your agent talk about a decision, you're looking at
the same thing.

## The record, and its alarms

A repository holds two kinds of thing. **Product** is what the work makes: the code, and docs like
this one. **Record** is why the product is the way it is: plans, as-builts and views. The record
points at the product. The product never points back, so you can copy a doc or a file anywhere and
nothing in it dangles.

That one-way pointing is what makes the record useful later. Because each entry knows exactly which
lines it rests on, phoropter can tell when those lines change. `phoropter affected` takes a change
and lists the entries it touches, so before you merge you can see which decisions your work runs
into.

**Views** are the record's alarms. A view is the team's current thinking on one topic, written down
with the entries and code it rests on, true as of one commit. As plans land, phoropter counts the entries
added since the view was taken that touch what it rests on: that's how far behind it is. Low drift
means use it. High drift on a view people still ask about means retake it: write it again from where
things are now, which the next plan's work or a housekeeping round does. A view nobody asks about can go, and nothing is lost, since the plans and code it
summed up are still there. A view earns its place because you'd want to be told when its ground
moves.

Docs are held to account in the same way, from outside. A plan grounds a doc passage by passage, each
entry anchored at a sentence and at the code or decision that makes it true. When that code changes,
the passage resting on it is named. This page is grounded that way, in phoropter's own repository.

## Where you meet it, day to day

A session starts with `phoropter hello`. It writes nothing. It says how the team works here, how you
like to work (from your own file, which travels with you between repositories), and what's come due:
a draft waiting to be read, guesses a week past the plan that made them, a view edited since it was taken, or work
done without a plan on ground a plan is anchored at. It notices; it doesn't police.

Running `phoropter` in a repository serves the site, and beside it the workshop, the app you and your
agent work in. In the workshop you read with the keyboard, follow a decision into its code and out to
the plans around it, read drafts and annotate them, and gather what you find into lenses: your own reading lists of
entries and code, with notes, for a question you're working on. It writes
only into `drafts/`, which usually isn't committed, and into your own settings. The site itself, the
record, runs no scripts at all. A repository can publish it, read-only, for anyone.

## What it isn't

- **Not a gate.** Nothing blocks a merge. Phoropter tells you what a change touches; what to do about
  it is yours.
- **Not a cop.** Work without a plan is fine, and often right. It's mentioned only when it lands on
  ground a plan is anchored at, and then as something to look at, not a violation.
- **Not coverage.** No one is trying to plan every line. The point is your understanding keeping
  pace with the work, where it matters.
- **Not a replacement for talking.** A plan is where a conversation's conclusions go so they can be
  argued with later, by someone who wasn't there, including you.

## Where to go next

`phoropter guide` prints how plans are written, and every site serves the same guide at `guide/`.
[Bringing a repository to phoropter](https://hypertheory-labs.github.io/phoropter/docs/onboarding/)
walks through what happens when a repository starts using phoropter. And the
fastest way in is to open a file you're about to change and read what rests on it.
