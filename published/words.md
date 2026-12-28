# Phoropter's words

Each of phoropter's words means one thing here, and most got that meaning in a plan. When a word
seems to mean two things, or you're about to explain one again, look here; when you're naming
something new, check the word isn't taken. "Magnet" nearly was, twice.

## The two sides

The **record** is what phoropter builds from plans, code and git: the same for anyone who builds
it, static pages where nothing runs. The **workshop** is where the record gets made, at `/s/`
beside it, served by the same binary; it writes only its own material and reads the record as any
client does.

**Product** and **record** split a repository the other way. Product is what the work makes: the
code, docs and what's under `published/`. It holds no anchors, so it can be read, copied or
published alone. Record is why the product is the way it is: plans, as-builts and views, which
ground the product by anchoring at it. The two uses of "record" agree: the record is the record of
the product.

## What a plan holds

A **plan** is decisions written just before the work, committed first and never edited after. Its
**entries** are each a **Decision**, a **Decline** (something turned down, with an **Until** when
it's only put off) or a **Guess** (a bet, with what would disprove it). Its **as-built** records
what happened: **Chose** (left open, then decided), **Changed** (decided otherwise) and **Answered**
(a guess).

An **anchor** is where an entry points, its `where:`: a file, a heading path, a symbol, another
entry, or a passage of a doc, usually with a **quote** that survives the code moving. To **cite**
is to point at another repository's page or file at a commit, with `cites:`, never fetched.

A **revisit** is a later plan changing its mind about an earlier one, asked in that plan's frame.
A **draft** is a plan not yet committed, one at a time, in `drafts/plan.draft.md`, annotated in
notes beside it; a **Question** is one of its prompts, with what happens if nobody answers, and
silence means proceed. **Redecorating** is changing anchored ground in a commit with no plan;
`phoropter hello` notices it and offers to write the plan afterwards, sourced as reconstructed.

**Deferred** is every Decline with an Until that no later entry has taken up: what was put off, and
what would bring it back.

## Code and its index

A **symbol anchor** names a function, type or method by its full name, and is found by asking an
index where it's defined at a commit; every other anchor is found by reading the file for its
quote. **SCIP** is Sourcegraph's format, borrowed for those names and for the tools that read code
(scip-go, scip-typescript); "SCIP anchors" in early plans are symbol anchors now. An **indexer** is
a small program that runs such a tool and prints only definitions, symbol to file and lines; the
contract is `indexers/README.md`, and an indexer needn't use SCIP. The **scheme** is a symbol's
first word, `scip-go` or `scip-typescript`, and picks the indexer. SCIP is the dictionary;
phoropter only looks up page numbers in it.

## What we think now

A **view** is what we think now about one **facet**, one side of the code. A **snapshot** is how a
view is kept: a file in `snapshots/`, at a commit, signed. A view earns its place by its alarm:
you'd want to be told its ground moved. **Retaking** a view rewrites it after plans land under it;
"N since" on its page counts those plans. A view that keeps growing explanation is a doc wanting to
exist, and when it's settled enough to teach, a plan **graduates** it into one.

A **doc** is anything written for readers, anywhere in the repository, holding no anchors. A plan
**grounds** it: each entry anchors at a **passage** of the doc (a heading path and a quote) and at
what makes that passage true. **Grounded**, more widely, means manifest in the code, a doc, or the
use the record quotes; the workshop's own things may point at what isn't grounded, because they go,
and what lasts may not.

## Between repositories

**Published** is anything under `published/`: product promised to others, each with a page and its
bytes at a commit. **Adopted** is a copy of another repository's published thing in `adopted/`,
with where it came from in `adopted/sources.md`. A **remote**, in the workshop, is another
repository's published site, read by the browser into the trail.

## The pair's own

A **lens** is a reader's own list of references in `drafts/lenses/`, never testimony and never read
by the record. A **session** is work with a lens as its **focus**; you start one, and **leave** it.

On the bulletin board in `drafts/lenses/`, a **magnet** is a question we might one day take a view
on, ending as a view, a plan, or nothing; a **specimen** is someone's note pinned for one piece of
work, and a **hold** a constraint on it, both gone when the work ends. The **shelf** (`shelf/`) is
older seeds, kept until they're turned into something or let go.

**Housekeeping** is a clean-up round done as plans: it asks the guesses that came due, weighs what's
deferred, and ends by retaking its own view.

## Moving in the workshop

**Home**, with nothing chosen, is four **doors**: reading the docs (the default), a new focus, a
lens, and exploring. Exploring with neither a draft nor a session is **gathering**, its root the
record's categories.

The **trail** is the columns after a **root** (a draft, a lens, or gathering's categories), each
what the one before it opened, so how you got somewhere stays on the screen. In the last column,
the next one is a **preview** of what the cursor is on. A **stop** is something `j` and `k` land
on. A column's **kind** is what it is, worked out from its path, once.

To **enhance** (`z`) is to see a stop's code in its file, whether or not a plan anchors there. The
**palette** finds anything, from `/` away from a list, and its pick goes on the end of the trail;
the **library** is the same thing by its older name, at `space e`.

The **mode** is what the hands are doing, Normal, Insert or Weighing, and **Weighing** is only the
name for something laid over the trail, the palette or enhance. The **work** is what they're doing
it for: a session, drafting, or exploring.

## Words proposed, not yet real

A view's **direction**, which way is forward for it, never a step, is a magnet. When it lands, its
plan says so here.
