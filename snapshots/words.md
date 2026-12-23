---
at: b577e64
---

# Words: what each of phoropter's words means here, and where it got that meaning

**View (Claude, retaken the same day with the six words asked about twice since the first take, and redecorating; the first take was read by Jeff; this one isn't yet):**
phoropter's words each mean one thing, and most got that meaning in a plan, which is where to
look when one seems to have drifted. A word that only lives in conversation gets explained again
every session; this view is so it doesn't. Each word below says what it means now and where it
got the meaning; the evidence list under the view points at each source.

**The two sides.** *Record*: what phoropter builds from plans, code and git, the same for anyone
who builds it, static pages where nothing runs (barathea's premise, serge's wording). *Workshop*:
where the record gets made, at `/s/` beside it, which writes only its own material and reads the
record as any client does (serge). *Product* and *record*, in bombazine's sense: code, guides and
`published/` are product and hold no anchors; plans, as-builts and views are record and ground
them. The two uses of "record" agree: the record is the record of the product.

**What a plan holds.** A *plan* is decisions written just before the work, committed first and
never edited after; its *entries* are each a *Decision*, *Decline*, *Guess*, or, in a draft, a
*Question*; its *as-built* records what happened, with *Chose* (left open, then decided),
*Changed* (decided otherwise), and *Answered* (a guess). An *anchor* is where an entry points
(`where:`): a file, a section, a symbol, another entry, usually with a *quote* that survives the
code moving. A *revisit* is a later plan changing its mind about an earlier one, asked in that
plan's frame. *Redecorating* is changing anchored code in a commit with no plan; a session's
start notices it and offers to write the plan afterwards, sourced as reconstructed (CLAUDE.md). A *draft* is a plan not yet committed, one at a time, annotated in notes; silence
means proceed. To *cite* is to point at another repository's page or file at a commit, never
fetched.

**Code and its index.** A *symbol anchor* names a function, type or method by its full name
(`` scip-go gomod <module> . `internal/site`/TraceQuote(). ``) and is found by asking an index
where it's defined at a commit, where every other anchor is found by reading the file for its
quote. *SCIP* is Sourcegraph's format, borrowed for those names and for the tools that read code
(scip-go, scip-typescript); "SCIP anchors" in early plans are symbol anchors now (gimlet, then
seersucker). An *indexer* is a small program that runs such a tool and prints only definitions,
symbol to file and lines (seersucker; `indexers/README.md` is its contract, and it needn't use
SCIP). The *scheme* is a symbol's first word, `scip-go` or `scip-typescript`, and picks the
indexer. SCIP is the dictionary; phoropter only looks up page numbers in it.

**What we think now.** A *view* is what we think now about one *facet*, one side of the code; a
*snapshot* is how a view is kept, a file at a commit, signed. *Retaking* a view rewrites it after
plans land under it; "*N since*" on its page counts those plans. *Grounded*: manifest in the code,
a guide, or the use the record quotes; the workshop's own things may point at what isn't
grounded, because they go, and what lasts may not (the workshop view).

**Between repositories.** *Published*: anything under `published/`, product promised to others,
each with a page and its bytes at a commit (percaline). *Adopted*: a copy of another repository's
published thing in `adopted/`, with where it came from in `adopted/sources.md` (holland). A
*remote*, in the workshop, is another repository's published site, read by the browser into the
trail (bunting).

**The pair's own.** A *lens* is a reader's own list of references in `drafts/lenses/`, never
testimony (percale, then barathea). A *session* is work with a lens as its *focus*; you start one,
and leave it. On the bulletin board in `drafts/lenses/` (CLAUDE.md, a pair convention, not a
plan): a *magnet* is a question we might one day take a view on, ending as a view, a plan, or
nothing; a *specimen* is someone's note pinned for one piece of work, and a *hold* a constraint
on it, both gone when the work ends. The *shelf* is committed seeds for later. *Housekeeping* is a
clean-up round done as plans, then retaking its view, which also watches the guesses and
deferrals still open.

**Moving in the workshop.** The *trail*: the columns after a *root* (a draft, a lens, or
gathering's categories), each what the one before it opened (wincey). *Gathering* is exploring
with neither a draft nor a session, its root the record's categories (tammy). The *doors* are
home's three ways in: a new focus, a lens, gathering. A *stop* is something `j` and `k` land on
(drabbet). A column's *kind* is what it is, from its path, once (calendered). The *look* is
holding shift to glance at what's under a stop without opening it. To *enhance* (`z`) opens the
*zoom*, a closer view of any piece of code evidence, whether or not a plan anchors its file
(sacking); Enter goes deeper instead, a new column (wincey). The *library* is the palette,
`space e`: everything, lenses and views first, last touched first, `/` to filter (phoropter-ui's
explorer, grown into it).

**Words proposed, not yet real.** A view's *explanation* (a sibling file holding the long
version, which agents can skip) and its *direction* (which way is forward, never a step) are
magnets, 2026-12-23. When either lands, its plan says so here.

**Read this when** a word seems to mean two things, before explaining one again, or when naming
something new (check the word isn't taken: "magnet" nearly was, twice, on 2026-12-23).

**How sure we are:** each meaning is quoted from its source; which words earn a place is Claude's
pick from one day's re-explanations. Jeff read it and found nothing he disagreed with, and said
what it's for better than this did: "I don't have to *agree* with it 100% ... it is a good bit of
friction if I am deeply reading and thing on an entry 'that doesn't sound quite right...' - either
I've got the wrong idea about a thing, or we aren't in agreement on it yet ... And I love how that
will certainly drift over time, which means OF COURSE this should be in a view."

**Not settled:** whether a view is the right home for this, or it's the first explanation file.
A glossary is nothing but long content, and a view's bullets are its evidence, so the words
can't be a list here; that strain is evidence for the magnet on explanations.

**Evidence wanted:** a word explained twice that isn't here; a word here that two people use
differently. The first take's own came within hours: zoom, the library, symbol anchor, SCIP,
indexer and scheme were each asked about again, which is what this retake adds.

**What it's for:** saying a word once. When a plan coins or changes one, the retake adds it.

- `` plans/2026-12-21-serge.md › Barathea's premise is reworded: the workshop is beside the record, behind `/s/` ``
    Record and workshop.
- `plans/2026-12-20-bombazine.md › A premise: product and record`
- `published/guide.md › 1. Write the plan`
- `published/guide.md › 4. Write the as-built`
- `published/guide.md › 6. When an earlier plan's ground is wrong, revisit it`
- `published/guide.md › Drafts (optional)`
- `` plans/2026-12-21-cretonne.md › An entry cites with `- cites:`, beside `where:`, never in it ``
- `published/guide.md › Snapshots`
    View, snapshot, facet, retake.
- `snapshots/workshop.md`
    quote: `Whatever it ends in is grounded only when`
- `` plans/2026-12-20-percaline.md › Anything under `published/` is published ``
- `` plans/2026-12-20-holland.md › Copies live in `adopted/`, at the root, under a name we choose ``
- `plans/2026-12-23-bunting.md › A remote page is a column in the trail, at its full address`
- `` plans/2026-11-01-percale.md › A lens is a markdown file of references, the syntax `where:` already uses ``
- `plans/2026-12-22-barege.md › "Set the focus down" is called "leave the session" everywhere`
- `CLAUDE.md`
    quote: `**The bulletin board**`
    Magnet, specimen, hold, the shelf: the pair's words, in a convention, not a plan.
- `CLAUDE.md`
    quote: `**Housekeeping**`
- `plans/2026-12-22-wincey.md › The panels are a trail of columns, the root first`
- `plans/2026-12-22-tammy.md › Gathering is the trail, its first column the record's categories`
- `plans/2026-12-22-tammy.md › With no draft and no focus, home is three doors`
- `plans/2026-12-22-drabbet.md › Stops and acts come from one module, and an act's name is a type`
- `plans/2026-12-21-sacking.md › Every piece of code evidence can be enhanced, whether or not a plan anchors its file`
- `plans/2026-12-22-wincey.md › Enter goes deeper; z enhances`
- `ui/src/app/Library.tsx`
    quote: `// The explorer (brocade), grown into the library (matelasse), a palette (organza), its name since tabaret`
- `plans/2026-10-30-gimlet.md › SCIP anchors resolve through the index; other anchors by their quote`
- `plans/2026-10-31-seersucker.md › An indexer is a program that prints definitions as JSON`
- `plans/2026-10-31-seersucker.md › The scheme an anchor names picks its indexer`
- `CLAUDE.md`
    quote: `**Redecorating:**`
- `` plans/2026-12-22-calendered.md › `kindOf(path)` says everything about a column, once ``
- `snapshots/keyboard.md`
    quote: `Holding shift is the look`
