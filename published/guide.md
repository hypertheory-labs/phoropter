# Working with plans

A plan is a short markdown file that records what you were thinking before a piece of
work: what you decided, what you turned down, and what you guessed, each with its reason
and where the reason came from. The code shows what was done. The plan shows why, in a
form you can argue with later.

New to phoropter? [What phoropter is](https://hypertheory-labs.github.io/phoropter/about/)
says what it's for, before any of this; every site serves it at `about/`.

This guide is the format, in the present tense. The plans that decided its rules are
listed at the end, as history; nothing here needs them. Phoropter, the tool serving this
page, reads plans written this way and links them to the code they're about.
Phoropter publishes this guide (it's `published/guide.md` in phoropter's repository),
and every site serves the copy from the binary that built it. A repository that wants to
say which version it follows can adopt it.

## An example

From mock-control, a plan about getting a library ready to publish:

```markdown
## Decision: Selectors use the library's prefix, `mock-panel`
- where: `` scip-typescript npm @hypertheory-labs/mock-control . src/lib/panel/`mock-panel.ts`/MockPanel# ``
- quote: `selector: 'app-mock-panel',`

**Because (Jeff):** a rename is cheapest before the first publish. Breaking the class
apps is fine.
```

A heading says what kind of entry it is. The list says what code it's about, with a
quote of the exact text as it was. The bold lead says where the reason came from. The
quote no longer matches today, because this plan's own work renamed it, and phoropter
shows both versions side by side.

## 1. Write the plan

Name it `plans/YYYY-MM-DD-<name>.md`. The date is the day you say "we're implementing
this," and it's written only in the filename, so it can't disagree with a second copy.
The name is any unique word that means nothing, so it can't turn into a category.
Look in `plans/` before choosing; `phoropter check` says when a name is taken. If two
plans do end up sharing a name, the first keeps `plans/<name>/` on the site, and the
later one's page is `plans/<date>-<name>/`. Each page links to the other. Neither file
is renamed, since plans aren't edited once committed.

The frontmatter has `base:`, the commit you're deciding against. Then a `# Title`, and a
short opening paragraph saying what the work is and why now, before any entries:

```markdown
---
base: e92038c
---

# Get the library ready to publish

The class apps have used mock-control from inside the workspace. Before anyone installs
it from npm, its names and setup should be the ones we'd keep.

## Decision: …
```

### Entries

Three kinds, each a `##` heading:

- `## Decision: <title>`, then `**Because (<source>):**` and the reason in prose.
- `## Decline: <title>`, the same, for something you considered and didn't do. Only
  for alternatives someone actually raised. Never invent strawmen to look thorough. When
  it's put off rather than refused, add `**Until:**` and what would bring it back.
- `## Guess: <title>`, then `**Disproved if:**` and what would show it wrong.

Reasons stay prose. A reason squeezed into a field gets shorter and worse.

### Sources

Every reason says where it came from, in the parentheses: a person's name, `measured`,
or `Claude, not asked` (or whichever agent). Combine them when that's the truth: `Jeff
and Claude`, `measured, then Claude, not asked`. An agent told to do something won't ask
why, so the record has to show when nobody said. A reason the agent guessed stays
labeled that way until someone confirms it.

When a draft's open question went unanswered and its fallback became the decision, say
so, under the drafter's own name: `Claude, unanswered, so its fallback`, or `Copilot,
unanswered, …`.

### Anchors

An entry can say what it's about, as a list under its heading:

- `- where:` one of three things.
  - **A file path,** optionally narrowed with `›`: a heading path in markdown
    (`README.md › Setup › 1. Install`), or a key path in JSON (`package.json › version`).
    It works in any language, with nothing installed. In markdown, the last part names
    a heading, and the parts before it name some of its ancestors, in order; you can
    skip levels, so `README.md › 1. Install` works too. A part matches a heading
    trimmed, as written or with its formatting removed (`` `--describe` `` or
    `--describe`, `*Notes*` or `Notes`), and case counts. If two headings match, the
    first is used. In JSON, the parts are keys from the top. A quote is then searched
    for only in that section.
  - **A symbol,** like a class or a method. Run `phoropter symbols <file>` and paste one
    of the lines it prints. You never choose an indexer or type a scheme: phoropter
    picks the indexer by the file's extension, and the symbol's first word records
    which one found it. `phoropter indexers` lists what this machine can index. A file
    with no named declarations, like a `Program.cs` of top-level statements, has no
    symbols: anchor its path, with a quote. How symbols are spelled, and how to write
    an indexer, is in `indexers/README.md` in phoropter's repository.
  - **Another plan's entry:** `plans/<file>.md › <entry title>`.
- `- quote:` exact text from the file at the base, so a reader can tell which lines you
  meant. It's searched for only in the anchor's own file, or the section its path names.
- `- where (new):` something the work will create. No quote, since it doesn't exist
  yet.
- `- cites:` another repository's page or file, and the commit it was read at:
  `` `https://…/plans/dimity/` at `a1b2c3d` ``, or an address that already names the
  full commit, as GitHub's and Codeberg's addresses of a file at a commit do. A citation
  points out and grounds nothing here, so it's its own line, never a `where:`. Phoropter
  doesn't fetch it: `check` calls it `external`, and fails one with no commit, since it
  could change under the plan. An entry can have citations, anchors, or both.

Values go in code spans. When a value contains a backtick, use a double-backtick span:
`` `a `b` c` `` breaks; ``` `` a `b` c `` ``` doesn't. Keep the spaces inside the double
backticks on both sides. Markdown removes them only in pairs, so a value that ends with
a backtick, like ``` `` plans/x.md › The `when:` field `` ```, keeps a stray space
without the first one.

Anchor at the code as it is when you decide. The plan's own work will move it, and
that isn't drift: drift is measured from where the work landed.

Keep a plan small enough for one person to review in one sitting.

## 2. Commit it before the work

Run `phoropter check plans/<file>.md`. It prints each anchor's status, read from your
working tree, and exits 1 if any names something that isn't there: a quote, a file, a
heading, a symbol or an entry. Fix those first. For a draft, it also lists what earlier
plans have already said at each anchor. Read those. If the plan changes something an
earlier plan decided, say so in the entry and anchor that entry.

Then commit the plan, before the work. That's how git shows the plan came first. From
then on it's never edited. You don't revise what you believed; you write a new plan
that links the old one.

## 3. Do the work, and depart from the plan when the code disagrees

Don't force a plan through code that doesn't share its understanding, and don't quietly
do something else. Depart, and write it down in the as-built. Whether the departure was
right is a later conversation.

## 4. Write the as-built

`<plan>.as-built.md`, beside the plan. Its frontmatter has `head:`, the commit where the
work landed. Its anchors point at that commit, because they're about code the work made.

Three kinds of entry:

- `## Changed: <title>`: the work departed from the plan. `**Because (<source>):**`
- `## Chose: <title>`: the plan left something open, and you decided it.
  `**Because (<source>):**`
- `## Answered: <the guess's own title>`: one of the plan's guesses, answered against its
  `Disproved if`. `**Answer (<source>):**`, then one of `held`, `disproved`, `partly
  disproved`, or `not tested`, then how much evidence that rests on.

Keep departures and choices apart. A reviewer wants the departures first, and `Chose:`
is the comfortable label.

Anything else worth knowing, like a finding that isn't an answer to a guess, goes in
the as-built's opening prose, not in an entry.

Before committing it, run `phoropter check` on it too. Its anchors resolve at its
`head:`, which is already a commit, so you can fix them before anyone has read it.

An as-built can say nothing changed. Nothing requires one, and nothing flags a missing
one.

Write it when the work lands, not later. Departures and choices are freshest then, and
in a week they're reconstruction. Don't wait for a guess that needs real use to answer:
answer it `not tested` now, and say what it has rested on so far. When the use comes, a
later plan restates the guess and answers it (step 6), and the original's page shows
that answer.

## 5. It freezes

An as-built is frozen once someone else could have read it, because from then on
someone may have anchored to it, and it mustn't change underneath them. Before that, fix
it freely. When that is depends on how your team shares work: a push, a pull request, a
merge. If you're unsure, treat it as frozen once it's merged into your main line.
Anything learned after that belongs in a new plan or a revisit. Phoropter can't tell
when this happened and doesn't check; it's advice with a reason, not a rule it enforces.

## 6. When an earlier plan's ground is wrong, revisit it

If the work runs into something an earlier plan decided or assumed, don't decide it
inside the current plan; that re-decides the old plan in the wrong frame. Stop, and say
so in the current as-built: `## Changed:` "stopped here; revisiting …". Then write a
revisit: a new plan with `revisits: plans/<file>.md` in its frontmatter, naming exactly
one plan. It asks the question in that plan's frame, and every reason says what moved:
the world, the code, or your understanding. The outcome can be "it still holds."
Revisiting your own plan is the same move.

Sometimes the earlier plan never wrote down what it assumed. Then the revisit anchors
where the assumption shows, in the code or the docs, and says it wasn't in the plan.
That records a gap in the old plan, which is worth knowing too.

To answer a guess from an earlier plan, restate it as a `## Guess:` in your plan,
anchored at the original, and answer it in your as-built. The anchor is what connects
them: the original's page shows your answer, and once it isn't `not tested`, the guess
is no longer open. One later plan can do this for many guesses at once, when use has
settled them: restate each, anchored where it was made, and answer them all in its
as-built.

The original guess and everything anchored at it make one stream, listed at `guesses/`:
what was guessed, each restatement, and each answer, in the order the plans were added.
The latest answer is where it stands. So to correct an answer that turned out wrong,
don't argue with the old as-built: restate the guess again and answer it again. When you
find that two earlier guesses were really the same question, anchor your guess at both.
It joins their streams, and its answer reaches both.

## Drafts (optional)

Most plans are never drafts: they go straight to `plans/`. A draft is for when the
agent's confidence or the shared understanding is thin, or when the pair has agreed,
for a session, that the person sees every plan first, not to judge it but to follow
it. Who decides that is the pair's to work out. It's never an approval gate: a draft
serves the agent's confidence and the person's understanding, not permission.

Work in progress lives in `drafts/`, at the repository's root, and `plans/` holds
testimony and nothing else. A repository has at most one draft, `drafts/plan.draft.md`.
Phoropter reads that file and its notes, `drafts/plan.draft.notes.md`, and nothing else
in `drafts/`, so whatever tool the pair works in can keep its own material there.
One fixed name means anyone can see whether a plan is being drafted, and drafts can't
pile up into a backlog. Each branch or worktree has its own working tree, so parallel work isn't
blocked. A draft that wants to be two plans gets smaller; the rest waits for the next
one. Ignoring `drafts/` in git is a suggestion: on a branch, committing it lets a
mentor or senior read a draft before the code exists. On main, what lands is plans.

Annotations go in `drafts/plan.draft.notes.md` beside it, in the
[annotating agreement](https://github.com/JeffryGonzalez/annotations.nvim)'s format.
An open question is one of that agreement's prompts, at any heading level below the
entry it belongs to, with what happens if nobody answers:

```markdown
### Question: Should phoropter also look anywhere else for a draft?
**If unanswered:** no. One name, and nothing else to configure.
```

`Select` lists its options as the first bulleted list; `Affirm` is yes or no. A draft
can have no questions at all: "look, then tell me to go." The person answers in notes
beside the draft, or in conversation. Don't turn a draft's prompts into a form: they're
there to be thought about at the person's pace, in context.

The notes quote the draft's lines, so while a notes file exists, the draft doesn't
change. To answer the notes before converting, rewrite the draft taking in every note,
then delete the notes file: all of them or none. A reply that isn't a rewrite (an
answer, a confirmation) goes in conversation, and the draft stays as it is.

When the pair is confident, the draft converts, whether or not every prompt is
answered, since silence means proceed. Converting writes `plans/YYYY-MM-DD-<name>.md`
(the date is today, the day you say "we're implementing this"), folds each answer into
its entry's reason, labels a fallback that became the decision (`<the drafter>,
unanswered, so its fallback`), drops the prompts, and deletes the draft and its notes. The notes
aren't kept: they're mostly the questions that lined up someone's understanding, and
what mattered from them is in the reasons now. An answer that turns down a question's
premise, or creates work the draft didn't have, becomes an entry of its own, usually a
Decision, not a clause in another entry's reason.

Before anyone reads a draft, run `phoropter check drafts/plan.draft.md`, and read what
it says is already there.

Phoropter's dev server shows the draft at `draft/`, re-read on every request, with its
anchors resolved, its prompts and their fallbacks and answers, and each annotation
after the entry it quotes. It says it's the working tree, not a commit. A built site
never contains a draft.

### Saying something about landed plans

A landed plan is never edited. To say it matters to something now, gather it in a lens,
in whatever workshop the pair uses: the plans and entries, and what you think about
them together. Then hand it over. A lens carries the frame, "look at these together,
and here's why", which a note on one plan doesn't. Answer it in kind: a revisit when a
plan's ground has moved (its opening cites the lens), a citation when a plan bears on
the work at hand, or a reply when it holds. Phoropter doesn't read lenses or show them;
they're the workshop's.

## Product and record

A repository holds two kinds of thing. **Product** is what the work makes: the code, and
documents written to be read on their own, like docs. It knows nothing of the plans.
**Record** is why the product is the way it is: plans, as-builts and views. Record
grounds product by anchoring at it, and product holds no anchors, so it can be read,
copied or fetched alone and nothing in it dangles.

Three folders, each for one thing:

- `docs/`: product, for whoever reads it (`guides/` is read the same way, under its old name).
- `published/`: product, promised to others.
- `snapshots/`: record, visible to anyone, promised to nobody.

**Grounding goes inward.** Plans, as-builts, views and docs hold still, so they can be
anchored at. Lenses, issues and conversations are outside: they point in, at an entry or
at a view as of a commit, and nothing in the record points back at them, because they
don't hold still. That's why a lens is ephemeral: once something should rest on it, it
should become a view. An issue is a lens for a wider audience. Written in prose ("line 154
does X"), it can't be read against the code a month later. If it names the view it's about,
at a commit, the view's page shows everything that's landed since.

## Views

A view is a projection of the code and the decisions behind it, taken for the work at hand,
signed, with the entries and code it rests on. It's kept as a snapshot, a file in
`snapshots/`, which says what it is: true as of one commit. A view earns its place when
you'd want to be told that its ground moved, and that's what drift tells you: low, use it;
high and still asked, retake it; nobody asking, delete it, and nothing is lost, since the
plans and the code it projected are still there. A few views are kept for exactly that
alarm, quiet on purpose. Explanation doesn't belong in a view: what's there and how it
works, or how to do something, goes in a doc, and the reasons stay in the plans. A view
that keeps growing explanation is a doc wanting to exist. The next
section, "Snapshots", is how to take one, retake it, and use it.

## Snapshots

Plans say what was decided, one change at a time, and nobody reads them as a list. Code
says what's there now, and not why. Neither says *how we think about this*, which lives
in people's heads until someone leaves or forgets. A snapshot writes it down: the
pair's current view of one facet, as of one commit, with the entries and code it rests
on. "Nothing writes plans or git, and every other write is named." "Pages state facts,
never verdicts." One facet, one claim, signed with whose view it is.

That's what makes drift mean something. With no view written down, change is just
change. Against a view, it's a question: have we moved on, or strayed? A view can judge
the present, good or bad. "Our accessibility is poor right now" is as much a view as
"we handle personal data correctly here", and moving away from the first is progress
while moving away from the second is straying. Phoropter can't tell those apart; the
view's sentence can, so write it so that it does.

**Three words, each for one thing.** A *view* is what we think now about one facet: it's
what a reader comes for, what drifts, and what gets retaken. A *snapshot* is how a view
is kept: a file, at a commit, signed. A *facet* is the topic, one side of the code. Code
has many facets, so one file can sit under several views at once, but each facet has
one view at a time. The goal is one snapshot per facet, and two that say nearly the same
thing are usually only noticed once both exist.

**A reference, not a record.** An artist keeps a reference photo beside the canvas and
glances between them while painting. A snapshot is that photo for the code: you don't
maintain it, you look back at it.

**Few, signed, and kept on purpose.** Lenses are personal, and they're the workshop's:
anyone makes one, shares it, throws it away. A snapshot is a thing the project holds, in `snapshots/<topic>.md`,
committed, one per topic. Someone who thinks about the whole system usually takes them,
and each names its source. It's a view, not testimony, so it isn't in `plans/`. The
view sentence is the hard part, and it shouldn't be easy: a list of entries can only
grow, but a claim can be contradicted.

### Writing one

```markdown
---
at: 49786b2
---

# Writing

**View (Jeff and Claude):** nothing writes plans or git, and every other write is
named: which file, who writes it, and the guard that makes it safe.

- `plans/2026-10-30-gimlet.md › Read-only`
    The origin. Its reason is narrower than its title.
- `src/notes/write.ts`
    quote: `if (sha256(onDisk) !== pageSha256) {`
    The guard itself, in code.
```

`at:` is the commit the view was taken at. The first paragraph is the view, with its
source the way a reason has one, like `(Claude, from the code)`: whose view it is, never who
hasn't read it, since pushing a view is reading it. The source can hold parentheses if they're
balanced, and `check` fails a snapshot whose first paragraph isn't a view, because its
page won't show one. Then the evidence, one reference per line, each
with a note under it if you like: an entry, a whole plan, another snapshot, or code (a
file, a heading path, a symbol, or a file with a `quote:` line under it), or another
repository's page, cited as an entry cites one (`` `https://…` at `a1b2c3d` ``). Code in a
snapshot is code the view rests on that no plan explains yet. In a repository with no
plans, all of it is. Run `phoropter check snapshots/<topic>.md` before committing one. A
reference to a file that's in the working tree but not committed, such as a view taken in
the same change, passes as `uncommitted`: commit them together.

Every bullet in a snapshot is a piece of evidence, wherever it sits. A list in the
prose is numbered, or `check` will report its lines as references that name nothing.

Between the view and the evidence, prose of your own. These parts have earned their
place so far, and none is required:

- **Read this when…:** the situation that should send someone here, for whoever's in
  the pair. It's what makes a view findable by need, not by name.
- **How sure we are:** what it rests on (one trial, daily use, a measurement) and what
  that didn't settle. No threshold: "enough" depends on what's being decided.
- **Evidence wanted:** what would settle it. A later plan that bears on it can anchor a
  Guess here, and it shows on the view's page until a retake weighs it.
- **What it's for:** how it ends. It graduates into a doc, or it's abandoned, and
  either way the commit that deletes it says why.
- **Against:** a note under a piece of evidence, starting `Against:`, says how that piece
  pushes back on the view. Look for these when taking or retaking one. A view with none
  should mean you looked.

### Using one

A view starts a change (read the views a draft will work under first), answers a draft (anchor at
it and weigh it), scopes a review, and is retaken after plans land under it. It's deleted only when
its topic stops mattering, or graduated into a doc by a plan: an entry anchored at the snapshot says
why it's settled, `where (new):` names the doc, and the work writes the doc and deletes the snapshot in
one commit, so the view's history ends saying where it went. [How do we use a view?](using-a-view.md)
says how, each in turn.

### What its page shows

Facts, and no verdict: its evidence, and for each piece of code, the entries anchored
there now; the entries in plans and as-builts added since `at:` that touch it; and its
earlier views. An entry touches a snapshot when it anchors at its evidence, at the
snapshot's own file, or at the code its evidence entries are anchored at, one step and
no further, and the page says which. Whether the view still holds is the retake's
question, and a person signs the answer.

### What a snapshot isn't

- **A backlog.** It says where things stand, not the steps to change them.
- **An ADR.** Not one decision frozen at one time, but the current view across many,
  kept current by retaking.
- **A mission statement.** Larger views are named once their parts exist, not first.
- **A score.** There's no threshold to stay under, only a view to look back at.

## Starting a session

`phoropter hello` is the first thing to run, by an agent or a person, and it writes nothing. It prints
how we work here (`snapshots/how-we-work.md`, the first plan and its revisits as a view), how you work
(`how-i-work.md` in phoropter's settings folder, a person's, which phoropter never parses), the docs
here, what's come due, and where the site is served. A view edited after its take is come due until
it's retaken, or weighed in a commit with a `Weighed: snapshots/<file>` trailer, so `at:` keeps saying
how far behind it is. [What does hello say, and why?](starting-a-session.md) goes through each part.

## Housekeeping

A housekeeping round is a clean-up done as plans, and part of working this way; a repository says only
how often, in how-we-work. It answers the guesses that came due by restating each and answering them
in its as-built (step 6), weighs what's deferred, and ends by retaking `snapshots/housekeeping.md`,
which carries every deferral still standing and the guesses being watched. Converting the first plan
takes the first housekeeping view. `phoropter hello` says when a round is due: two weeks since the
last, a dozen plans since, or guesses waiting. [How does a housekeeping round go?](housekeeping.md)
walks one.

## Docs

A doc is anything written for readers: a tutorial, a walkthrough ("show me how auth works
here"), an explanation, a how-to, a talk's outline. Style is the writer's, and so is where it
lives. Like code, it's product: it holds no anchors, so it can be read, copied or published
alone, and nothing in it is checked, so it can say anything. A diagram stays as its source
(mermaid, say): an agent reads it as text, and the record's pages run no script.

What keeps a doc honest is the record, from outside it. A plan grounds it: each entry anchors
at a passage of the doc and at what makes that passage true, the code or an earlier decision.
A passage is anchored like code, by a heading path where the doc has headings, with a quote
for the sentence, or by a quote alone:

```markdown
## Decision: The onboarding doc says init never edits your instructions file
- where: `docs/onboarding.md › 3. What you're told: the pointer, and where it would go`
- quote: `Init finds which one you have and never edits it`
- where: `init.go`
- quote: `for _, name := range []string{"CLAUDE.md", "AGENTS.md"} {`
```

Write the doc as the plan's work, then ground it passage by passage in the as-built, which
also says what the doc claims beyond the plan: exceeded, unsupported, contradicted, or kept on
purpose as rhetoric. From then on the doc moves with what it rests on. When the code changes,
`phoropter affected` names the entry and its passage; when the doc changes without a plan,
it's redecorating on an anchored file, which `phoropter hello` lists; when a decision is
revisited, the doc's entries show it. Wording is free. A change to what it claims is a
decision, so it's a plan, usually a revisit of the one it was written after. Don't drop a doc
in without one: something worth teaching is worth saying why.

The markdown files at the top of `docs/`, and of `guides/`, are listed at `docs/`: in the order
`docs/index.md` gives them when there is one, then phoropter's own under "From phoropter". A doc
anywhere else has a file page once a plan anchors in it. A doc's page shows what it rests on,
passage by passage in the order they fall in it now, with any passage no longer found named;
what's touched it since it last changed; and every commit that changed it, each with the plan
its `Plan:` trailer names. A change with no plan shows as unplanned, which is fine for a clearer
sentence, and worth a look if the doc now says something else. In the workshop each passage is a
stop, with what rests on it beside the prose.

**`docs/index.md` is the table of contents**, when there is one. Its opening, up to its first `##`,
is what the site's home shows; the order it links docs in is the order they're listed everywhere
(`docs/`, the home, `phoropter hello`, the workshop), and its `##` headings are their groups. A link
to something under `published/` gives that a place among the docs too. Docs it doesn't link follow,
by title. Every doc's page carries that order as plain links: where the doc falls, the one before and
after it, and its own headings. Write links between docs as relative links to the files
(`[Serving](serving.md)`), which work on a forge, and the site sends each to its page. No index is
needed: without one, the docs are listed by title and the README's opening is the home's.

**Phoropter's own docs on working this way** reach every site, carried in the binary like this
guide: at `phoropter/<name>/`, listed after a repository's own docs as "From phoropter". They're
published, so a team that wants one kept as it stands can `phoropter adopt` it, pinned at a commit;
a team that wants a different practice writes its own doc and cites the one it departs from.

**Title a how-to as the question it answers:** "How do we request a token?", "Is that a unit
test or an integration test?". Someone with the question finds the doc by it, in `docs/` or in
`phoropter hello`'s list, with no search. It's advice, not a rule: nothing checks a doc's title,
and a tutorial or an explanation can be called whatever reads best. A doc usually grows from
a question someone asked: when nobody had written down how, the plan that answers it can write
the doc and ground it, so the docs grow from what people actually needed.

**What phoropter is** is phoropter's own front door, `published/what-phoropter-is.md`, and like
this guide every site serves it from the binary that built it, at `about/`, linked from every
page's header.

## Published documents

Repositories take things from each other. Anything under `published/` is published, of any
kind: no frontmatter, no list of kinds. The site lists it at `published/`, and each thing's
page shows what rests on it, what's touched it since, its history, the views facing it, and
where to fetch it at the site's commit: its bytes beside the page, and the host's raw
address when origin is GitHub or Codeberg. `phoropter check published/<file>` fails a
markdown link that leaves `published/`, because it would dangle in someone else's copy.
To adopt one, `phoropter adopt <its page>` copies it into `adopted/`, from the commit its
publisher's site was built at, and adds a line to `adopted/sources.md` saying where it came
from. Name the copy yourself if two would share a name. Commit both with the plan that says
why you adopt it. A Decline anchored at a clause in the copy is how you take an idea but not
all of it, and a view of yours citing the copy says how you stand to it. `phoropter adopt
--check` asks each publisher whether it has moved on, and writes nothing. Running `adopt`
again on the same page updates the copy, once your view, retaken, still holds. If you
need to change a copy, it's yours now: move it out of `adopted/`, in a plan.

**Inspiration or canon.** Inspiration is a citation: another repository's page and the
commit its site was built at, with nothing copied (`- cites:`, under Anchors). Any page can be inspiration, a view
most of all. Canon is a document brought in whole and kept read-only, with a view of ours
beside it saying how we stand toward it: "we follow it, except rotation".

**Only product can be canon.** Canon has to stand without the record behind it, so a
view can't be published: its evidence is its own repository's plans and code. A view
graduates into a document that can be, the way views graduate into docs. A published
document may link outward, to where a rule came from, but it holds no anchors.

**Two kinds.** A *wire contract* is a promise between running systems: the messages one
service sends another. A change can break a deploy, so the consumer quotes the clauses it
relies on, and "did those move?" is its check. A *pattern* is a doc written for others,
for example a way of letting people ask for things that are decided later, written so that
it can be handed to somebody with "let's use this". The consumer implements it again
itself, and nothing runs between the two.

**Two views facing each other.** The publisher keeps a view of each document it
publishes: what it promises, with the clauses and the code that keeps them as evidence.
The consumer keeps a view of its copy: what it relies on, its code beside their clauses.
Each repository retakes its own. A release is the commit that changes a published
document, plus the retake that says what's promised now and what moved. Compatibility is
both views retaken: if both hold, the consumer updates its copy in a plan, and if not, a
view says so. "This version of the app doesn't support that version of the library" is
then something anyone can read, and nothing enforces it.

**A lockfile for ideas, not packages.** A repository's version is its own commit plus the
list of what it adopted, each with its source and commit. Two apps that follow the same
pattern at different commits can be compared: the diff between the commits, and each
one's view. A copy that nothing in our record or product grounds isn't needed, so delete it.

**Publishing.** Moving a document into `published/` changes its kind: before, it could
be renamed at will, and now it's a promise. Move it in one commit with nothing else in it,
so the change is plain to see in review and git sees a rename: an anchor with no quote
follows its file through the renames git detected, so the plans that explain it stay on
its page. A copy records what can be checked: where it came from, resolved, and
the publisher's own version of it, never a hash computed here. A document isn't published
until a reader outside the repository can fetch it, so it needs a published site or a
readable repository.

**The far end is reachable, not built.** "If we knew everywhere an idea is implemented,
how many central services that provide it could we retire?" Starting there needs a
registry nobody keeps current. Each repository writing down what it adopted, for its own
reasons, makes that question a matter of reading the sites you know. An organization's
registry is one more repository, with no code, that publishes patterns and contracts.
There is no central list of adoptions inside phoropter, and that's on purpose.

## Deferred

Some Declines are a no; some are a not yet. A not yet says so with an `**Until:**` line
under its reason, saying what would bring it back, the way a guess says what would disprove
it:

```markdown
## Decline: Capitals as keys, here

**Because (Claude):** the keyboard's own question is open.

**Until:** the keyboard view is retaken, settling its modes.
```

A later entry anchored at it says what happened: a Decision takes it up, a Decline with no
Until lets it go for good, and a Decline with its own Until puts it off again. Each is a
stream, listed at `deferred/`, still standing first, so what's owed is read from the record
rather than remembered. `phoropter hello` counts the standing ones, and a housekeeping round
asks whether any has come back. A landed plan's Decline that reads as a not yet but has no
Until line isn't counted: restate it, in a later Decline with an Until anchored at it.

## Older plans

Plans are read as written. Plans from before a rule here existed may use earlier forms,
like an as-built that uses `Changed:` for everything, or a `cart:` line. Phoropter
shows them as they are and doesn't rewrite or flag them.

## Squash merges and rebases

A squash or a rebase replaces the commits a plan's `head:` names, and phoropter doesn't reconcile it:
it shows the text as written, and the as-built's anchors only at the generated commit.
[What happens to plans when we squash or rebase?](squash-merges.md) says more.

## Reading the site

Every page says which repository and commit it was generated from, and the profile, at `profile/`,
defines every link relation and microdata property, so an agent reads the same pages a person does.
An anchor shows what it pointed at on its own commits, so that's never lost; when a quote isn't in the
file now, the page traces it (moved, replaced, or removed) and its status still says `not-found`.
Plans aren't edited to follow code. [Reading the site, as a person or an agent](reading-the-site.md)
says what's on each page and how to fetch it.

## Publishing the site

A published site is what `phoropter build --out site` writes, on any static host. It holds testimony
only, never the draft or anything else in `drafts/`, and every link is relative, so it works under any
path. [How do I publish this repository's site?](publishing-the-site.md) has a workflow for GitHub
Pages.

## Where these rules came from

Each rule here was decided in a plan, and those plans hold the reasons in full. They're
history: most are in private repositories, their names mean nothing by design, and
nothing above needs them. They're listed for anyone who has access and wants to know
why.

- **The format,** its file names, entries, sources and anchors; committing the plan
  first; departing from it; keeping plans small enough to review in one sitting, which
  is still a guess: aide's lanyard, the first plan.
- **As-builts** and their three kinds of entry: aide's grommet. Reading the verdict as
  structure, and keeping findings in the opening prose: phoropter's burlap.
- **When an as-built freezes:** aide's awl said "committed"; phoropter's twill made it
  "once someone else could have read it".
- **The double-backtick rule:** phoropter's, after awl wrote one wrong.
- **Revisits:** aide's bodkin. Burlap is one, reversing quince. An assumption the old
  plan never wrote down: mock-control's tallow. Answering an earlier plan's guess:
  mock-control's vellum.
- **Labeling an unanswered fallback:** phoropter's sorrel and marl.
- **Drafts:** phoropter's loden. `drafts/`: tarlatan. Notes on landed plans: tarlatan and
  organza, retired for lenses by barathea, which also made the rest of `drafts/` the
  workshop's.
- **Squash merges and rebases:** phoropter's twill.
- **Checking a plan's anchors before committing it,** and how a heading path matches:
  phoropter's crepe.
- **Answers that become their own decision, and these citations moving here:** phoropter's
  poplin, from the first repository outside phoropter to use it.
- **Citing another repository** (`cites:`): phoropter's cretonne.
- **The workshop at `/s/`:** phoropter-ui, which came home in phoropter's serge; its own
  record stays in its archived repository.
