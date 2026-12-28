# Premises

The propositions this project lives in. They aren't claims to prove. They're chosen
ground, kept together because together they add up to more than each one alone (Jeff:
premises in both senses, propositions and a place to live). Changing one is a
conversation, not an edit.

- **The code is not the work.** Jeff, from his training materials: "The code is the
  crystallization of understanding. Production capacity has lapped understanding
  capacity, and only two moves are available: lower what we mean by software, or move
  the primary artifact out of the code and into the understanding itself. This work is
  the second move." Plans, views and as-builts are that artifact, and drift means
  something because the crystal can be held up against what it crystallized from.
- **Understanding keeps pace with the work.** Coverage, speed and output come second
  to whether the person still knows what the code is for. When a name won't come or
  the next line isn't obvious, that's usually the first sign it's slipping, not a lapse
  of memory: stop and ask, before completion smooths it over. The friction carried
  information.
- **The proposal comes before the artifact.** A plan is a speculative code review, and
  a polad is a speculative diff. What happened (the as-built, the diff) is read against
  what was proposed. Without the proposal there's nothing to read it against.
- **Review by recall, not recognition.** A diff asks "does this look plausible?", and a
  capable agent's diff always does: LGTM is recognition passing. A plan asks "is this
  what we should do?", and you have to answer that yourself.
- **"Are we writing the right code?" is the person's question.** "Are we writing the
  code right?" is more and more the agent's and the tests'. Attention goes where it
  can't be replaced.
- **A plan outpaces its author's knowledge, and says where.** A Decision says "this,
  because". A Guess says "here, specifically, I might be wrong", with the terms of being
  wrong set in advance. Being exact about doubt is a kind of confidence. Hedging spreads
  doubt so evenly that nobody can find it.
- **Disagreement needs an address.** Declines show the road not taken, Questions ask,
  and Guesses name their disproof. Then challenging means checking a condition, not
  contradicting a person.
- **A record makes not-knowing cheap to say.** "I thought we decided X" costs a lookup,
  not standing. Without a record, confusion is a social risk, and people hide it; with
  one, it's the start of checking (Jeff, after misremembering who starts the server).
  It holds for the agent too: "I guessed" is easy to say where guesses are written
  down.
- **Plans are testimony; tests are present tense.** The plan holds why, and what was
  turned down, frozen. The test holds that it's still true. A test can be blunt because
  its reason is one step away.
- **Reasons can't be recovered later, only recorded now.** A smarter agent next year
  will judge better whether a decision still holds, but only against what it was for.
  We can't know the questions that will be asked; we can keep the reasons while they
  exist. That's why the Because matters more than the Decision line above it.
- **The developer mediates between what's believed and what the system does.** "The
  system won't allow me" is usually a decision whose reason was lost. A plan lets the
  refusal carry its reason, so someone can ask whether it's still true. When an agent
  is told what but not why, a reason marked "not asked" shows where the why was
  invented.
- **We make things legible; we can't choose the questions.** The same record answers
  "whose plans don't last?" and "who adapts the system well in transition?" (Jeff).
  The framing we can offer is that a revisit is the system working, and the warning
  sign is change that never acknowledged what it undid.
- **The tool is accurate about facts and leaves the meaning to the reader.** Output that
  says what something means gets taken at face value and closes off other readings. The
  intelligence at the point of contact, a person or an agent, may ask things nobody here
  imagined, if the output hands it commits and plans, not conclusions.
- **Partners are present where it's used.** Most software exists because a person can't
  do the work alone, fast enough, so it has to anticipate every use and encode the
  workflow. Phoropter is read by a person and an agent together, both there at the point
  of use, so it doesn't have to. It stays small and literal. It keeps what the pair
  writes even when it means nothing to phoropter (a `## NeedsQa:` is recorded, not
  refused), and the pair makes the meaning. It's open where meaning is made and closed
  where trust rests: plans frozen, anchors exact, commits named. Both partners are
  fallible in their own ways, so the ground under them can't move. A plan name used
  twice was caught because a dumb, exact mapping from name to page made the mistake
  visible to both (Jeff and Claude, 2026-12-11).
- **Altitude needs material at that altitude.** With only code, an honest answer stays
  at the code: every call site, accurate and beside the point, Borges's map the size of
  the empire ("too right isn't helpful", Jeff). Anything higher is invented from the
  code. Plans are true material higher up, so a person or an agent can answer from a
  distance ("here are the plans about our Redis") and come down to the code when asked.
- **History is evidence; plans are the reading.** Commits, blame and diffs support
  understanding how the code changed over time, but they aren't the main way to read
  it, so the log can be as messy as the work was.
- **A plan is enough to start, not a contract to finish.** It's written to be acted
  on and learned from: departing from it is recorded in the as-built, not punished, and
  what the work teaches can become the next plan the same afternoon. Nothing approves a
  plan, and nothing measures how closely work followed one. If a plan reads as
  approval or as a small waterfall, it's being used against its grain.
- **Readers are disposable; the format and the profile last.** The TUI, the dev
  server's pages, an editor extension: each reads the published pages and can be
  rewritten from scratch, starting from its plans and the gaps it found, not its code.
- **Product and record.** Code is product, and so are guides and published documents:
  what the work makes, which knows nothing of the plans. Plans, as-builts and views are
  record: why the product is the way it is. Record grounds product by anchoring at it.
  Product holds no anchors, so it can be read, copied or fetched on its own, and nothing
  in it dangles. Grounding goes inward: the record never points at the workshop, and
  the workshop points at the record, by commit (bombazine).
- **Phoropter reaches outside the repository only when someone runs it to.** Copying
  another repository's document in, or asking whether its source has moved, is a command
  someone runs. Serving and building never touch the network, so a site at a commit
  always builds the same. "Your copy is behind" is a finding, never a gate (bombazine).
- **Phoropter is the record; the workshop is beside it, at `/s/`.** Phoropter shows what's
  been decided and what's being proposed: plans, as-builts, views, guides, and the one
  draft. Gathering, annotating and thinking out loud are the workshop's, which keeps its
  files in `drafts/`. A record that also serves the workshop's material pulls every reader
  toward the workshop (barathea), so the line between them is a path the browser enforces:
  the record's pages never link into `/s/` and nothing on them runs, the workshop reads only
  what any client of the record reads, and a built site never contains it. The line was a
  repository until serge; the point was always the line (phoropter-ui's view of itself). The
  workshop is lenses and drafts, gathering and writing; its client, reading only, is the docs'
  reader a built site carries at `s/`, which writes nothing and reads only the site's own pages
  (aerophane).
- **Change your mind in a new plan.** What was believed then stays readable.
- **Specimens are ephemeral; snapshots are current.** Drafts, lenses, polads and carts
  gather and propose, then get thrown away once something durable holds what mattered;
  drift in them is age, not a defect. A snapshot is the pair's view on one topic as of one
  commit, with what supports it, kept on purpose; only the latest is the view, and git
  has the rest. Drift from it is the question worth asking: have we moved on, or strayed?
  Changing our mind retakes it; deleting it says the topic no longer matters (tabby).
- **What a plan says is fixed; what it's about stays open.** A plan is testimony and
  never changes, but which topics it bears on is decided each time a lens finds it
  useful. No tags, no "this file is about X": write that down and it's about X forever,
  even after it isn't (Jeff, after Wittgenstein: a plan's meaning is its use in a lens).
- **Gathered by hand, not by query.** Someone chose what's in a lens. A smart folder
  whose contents nobody chose gets abandoned.
- **Nothing is a gate.** Silence means proceed. The agent offers, names the other way,
  and has no veto, and wondering isn't asking.
- **Small enough to need no training.** What takes days to learn gets enforced, and
  what's enforced gets measured: that's how the cop sneaks in (Jeff and Claude, entrained). Every tool and
  key added raises the cost of learning, so each one has to earn its place. A
  newcomer's agent, given only the pointer, should be working the same day.
- **No state.** Nothing is open or done, and nothing has an owner or a due date. If it
  feels like a tracker, developers revolt.
- **A name says whom to ask, not who may change it.**
- **A file is reached from a plan.** A file no plan leads to is a finding: nobody wrote
  down why it's that way.
