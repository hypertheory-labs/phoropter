---
base: 4f25a66
---

# What phoropter is, a doc for someone new, written as this plan's work

Drafted and converted 2026-12-27.

Explore now leads with Docs, and Jeff expects docs to be the way in. But the docs there are the
guide, which is the format, dense on purpose, and onboarding, which is steps. Nothing says, to
someone who's never heard of it, what phoropter is and why they'd want it. The README's first
paragraph comes nearest, and it's written for someone already deciding to install.

It's also the first doc written fresh under kasuri. Onboarding and auth were walkthroughs with their
anchors taken out, so their grounding was transcription. This one is written as the plan's work and
grounded passage by passage in the as-built, which is the path the guide now describes and nobody
has walked.

## Decision: `docs/what-phoropter-is.md` says what phoropter is and why you'd want it
- where (new): `docs/what-phoropter-is.md`
- where: `README.md`
- quote: `Read code through the plans that shaped it.`

**Because (Jeff: "the docs will be featured pretty centrally ... the natural in-road for the whole
thing"):** a front door needs a page that's for whoever comes through it. Ten minutes' reading, in
prose, with a diagram where one helps. It's for a developer on a team whose repository already
has plans: someone who arrived from a published site, or whose teammate just ran `init`, and is
asking "what am I looking at, and what's in it for me?" Not someone evaluating tools from scratch;
the README does that (Claude, unanswered, so its fallback).

## Decision: It covers the idea, the pair, the record and its alarms, and what it isn't
- where: `published/guide.md › Working with plans › Product and record`
- where: `published/guide.md › Working with plans › Views`
- where: `published/guide.md › Working with plans › Starting a session`

**Because (Claude):** in that order. The idea: write down what you were thinking before the work, and
read the code through it later. The pair: a person and an agent, reading the same pages. The record:
plans, as-builts and views ground the product (code and docs) from outside, and drift is the alarm
that something's ground moved. Hello and the workshop are where you meet all that each day. And
what it isn't: not a gate, not a cop, not coverage, and not a replacement for talking.

It sits beside the README's opening, not in place of it: the README keeps its paragraph, for
installing, and links the doc as where to start reading; the guide's opening links it too. One idea,
said twice for two readers, is cheaper than a README that sends everyone elsewhere (Claude,
unanswered, so its fallback; Jeff: "the one we can be a little wrong on for a while"). It doesn't
name the history (aide, norn, phoropter-ui): someone new needs what it is, not how it came to be,
and the plans keep that (Claude, unanswered, so its fallback).

## Decision: It's grounded passage by passage in the as-built, and the as-built says what it claims beyond its ground
- where: `` plans/2026-12-27-kasuri.md › A plan grounds a doc: each entry anchors at a passage and at what makes it true ``

**Because (kasuri):** each passage that makes a claim about phoropter anchors at the plan or code
that makes it true. A sentence that's teaching or opinion needs none, and the as-built names any
claim that's aspirational ("where am I off?") rather than leaving it to pass as fact.

## Guess: Someone new can say what phoropter is for after reading it alone
**Disproved if:** a fresh agent given only this doc (no guide, no CLAUDE.md, no plans) can't explain,
in its own words, what a plan is, why the record sits outside the product, and what drift tells
you, as Jeff judges its answer.

## Guess: Writing a doc fresh and grounding it afterwards is no harder than transcribing one was
**Disproved if:** grounding it takes more than one sitting, or more than a few of its passages turn
out to rest on nothing anyone decided, so that writing it is really deciding.
