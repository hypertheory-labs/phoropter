# What does hello say, and why?

`phoropter hello` is the first thing to run, by an agent or a person: the pointer `init`
prints for the agent's instructions file says so. It prints how we work here, how you
work, the docs here, what's come due, and where the site is served, and writes nothing.

**How we work here** is `snapshots/how-we-work.md`: the first plan, "How we work here",
and its revisits, folded into a view. Converting the first plan takes it, so it's there
from the first day, and every revisit of that plan retakes it.

**How you work** is `how-i-work.md` in phoropter's settings folder
(`~/.config/phoropter/`, or under `$XDG_CONFIG_HOME`). It's a person's, not a
repository's: a few lines of prose, read by any agent in any repository through `hello`,
and phoropter never parses it. What goes in it is which practices you use and how you like
to be worked with: "ask me for a lens of what to review", "end the day with a draft and a
lens of what we did", "recommend one thing and do it; no menus of options". What a team
agrees on goes in how-we-work instead, through a plan.

**The docs here** are listed by title and first sentence: the repository's own, what it
publishes, and what it's adopted, with where each came from. Past twenty, the twenty last
changed, and where the rest are. An agent asked to do something a doc's title names reads
the doc first; nothing makes it, but it can't miss that the doc is there.

**What's come due** is what phoropter can see from the record: a draft that's up, a
housekeeping round that's due, guesses that came due since the last round, views edited
after their take, and commits since the last `Plan:` trailer that touched a file an entry
is anchored in (work done without a plan, which can still get one, sourced as
reconstructed; a change nothing is anchored in is nobody's business).

**A view edited after its take** hasn't been weighed, whoever edited it: a take is a claim
of having weighed the whole view against the code at `at:`. Weighing an edit asks whether
it contradicts the view, extends it (and what evidence there is), goes unsupported, or
leaves something out. It ends in a retake, or, when the view as a whole wasn't weighed
again, in a commit with a `Weighed: snapshots/<file>` trailer, so `at:` keeps saying how
far behind the view really is.
