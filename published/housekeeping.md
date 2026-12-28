# How does a housekeeping round go?

Plans pile up, guesses come due, and views fall behind the code. A housekeeping round is
a clean-up done as plans. It runs the checks the guesses named (a command, or a period such
as "after a week"), asks the people here the ones only use can answer, all in one batch,
and answers them in one plan. Then it retakes `snapshots/housekeeping.md`: that take is the
round's tour, in reading order, and it carries every deferral still standing, with the
round it's from, and the guesses being watched. How far behind it is counts the plans since
it was taken.

Housekeeping is part of working this way, not an option; a repository says only how often,
in how-we-work. Converting the first plan takes the first housekeeping view, watching that
plan's own guesses. `phoropter hello` says when a round is due: two weeks since the last,
a dozen plans since, or guesses waiting.

## A round, in order

1. **Run what the guesses named.** `phoropter hello` lists the guesses that came due since the last
   round. A guess that names a command or a count is answered by running it; one that only use can
   answer goes to the people here.
2. **Ask in one batch.** Put the guesses only use can answer up as one draft, each a question with
   what you saw as its fallback, so the people here answer them at once, at their pace.
3. **Restate and answer.** The round's plan restates each guess as a `## Guess:` anchored where it
   was made, and its as-built answers them all (held, disproved, partly disproved, or not tested). The
   original's page then shows the answer.
4. **Weigh what's deferred.** `deferred/` lists every Decline with an Until still standing. For each,
   ask whether its Until has come: take it up (a Decision anchored at it), let it go (a Decline with
   no Until), or put it off again with a new Until.
5. **Look at the views.** A view far behind its take is retaken, or retired if nobody would want an
   alarm on it any more ([How do we use a view?](using-a-view.md)).
6. **Retake the housekeeping view.** It's the round's tour, in reading order: what the round did, what's
   still deferred, and what's being watched.
