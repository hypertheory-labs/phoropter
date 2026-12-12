# Seed: plans across people, through an issue

Jeff, 2026-12-11, after talking with a friend who maintains an inner-source project:
PRs arrive huge, full of agent notes, from submitters who don't understand them, and
the labor of understanding lands on the maintainer. Jeff's flow: a dev opens an issue;
The maintainer says "send me a draft plan"; the dev and their agent draft it and post it as a
comment; the maintainer replies with annotations, and maybe a lens or a snapshot ("look at it through
this, too"); they iterate; the PR carries the plan and its as-built. Jeff has "given up"
on tools making anyone understand (teaching since 1996); the point is that understanding
is tested where it's cheap, and sources ("Claude, not asked") show who decided what.

Nothing has been tried across people yet. Try it first in software-center, with Jeff
playing the maintainer, needing no phoropter change: a real issue, the draft posted with `gh` (ask
before posting: it's outward-facing), a reply comment pulled into
`drafts/plan.draft.notes.md`, then convert and open the PR. Learn whether the notes
format survives GitHub, whether unresolved anchors bother a reader without phoropter,
and how a lens or snapshot travels as a reply. Then ask the friend. Bears on the TUI as the
annotating tool for a draft from anywhere, and on the page-writes question.

Related, Jeff's digression: "Claude" as every source is odd. A plan roughly marks a
session, but when two agents meet in one plan (the dev's, the maintainer's), a source like "(Dev's
Claude)" works as a convention today; a DID per agent session (a decentralized identifier, as atproto uses) would make it
checkable (Chad Fowler's IRC for agents does something like it).
