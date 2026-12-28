# What do check's messages mean?

`phoropter check <file>` reads a plan, an as-built, a draft, a view or a published file from the
working tree, and for every anchor in it says what's there. Run it before anyone reads a draft, and
before committing a plan, an as-built or a view. It exits 1 if anything names something that isn't
there, so a script, or an agent, can gate a commit on it: gate on the exit status, not on the words.

## What it checks, and against what

The first line says what the file is and which commit its anchors are read at: a plan's and a draft's
at their `base:`, an as-built's at its `head:`, since that's what each is about. A view's evidence and
a published file are read as they are now. Then, entry by entry, each anchor's status, with a note
under it saying what was found where.

## The statuses

These pass:

- **found**: the quote is there, in the file, or in the section its heading path names. The note says
  where (`quote at line 30`), and when a quote matches more than once, how many times and where:
  worth a longer quote, so a reader knows which you meant.
- **no-quote**: the file is there (and the section, for a heading path), and the anchor has no quote,
  so there's nothing to search for. Fine for a whole file or a whole section; add a quote when the
  claim is about one line.
- **new**: a `where (new):` that the plan's work will make, so there's nothing to resolve yet.
- **uncommitted**: in a view, a file that's in the working tree but not committed, such as a view taken
  in the same change. Commit them together.
- **no-index**: a symbol anchor whose package couldn't be indexed at that commit, so whether the symbol
  is there isn't known. The note names the indexer; `phoropter doctor` says how to get it.

These fail the check:

- **not-found**: the file (or section) is there and the quote isn't. Usually the code moved since
  you copied the quote, or the quote was retyped instead of copied. Copy it again from the file. On an
  older plan, the record's pages trace where it went; the plan isn't edited to follow it.
- **no-file**: there's no such file at that commit. A typo, a file not committed yet, or one the work
  will make, which is `where (new):`.
- **no-path**: the file is there, and its heading path names no heading in it (or the file isn't
  markdown or JSON, so it has no headings to name). A heading path names each heading as it reads,
  from the top, joined by `›`; code in a heading is named without its backticks.
- **no-entry**: the plan is there and has no entry with that title. An entry's title is everything
  after `Decision:`, `Decline:` and the rest, exactly.
- **no-plan**: an anchor at another plan names a plan that isn't there.
- **no-symbol**: the symbol isn't in that commit's index. Usually its full name is off by a character;
  `phoropter symbols <file>` lists what's there, ready to paste.

## Under an anchor

On a draft, two more kinds of line say what you're building on, and neither fails:

- **already here: decision, `plans/… › …`**: an entry already landed at the same place. Read it before
  you decide something there: your plan might be a revisit, or might cite it.
- **a snapshot rests on this: …**: a view's evidence is at this place, with how far behind the view
  is. Your plan is working under that view, and might move it.

## Citations, published files and views

- **cites … external**: another repository's page at a commit. Phoropter never fetches it, so there's
  nothing to resolve. **no-commit** fails: the address doesn't name a commit, so it can change under
  you; use an address at a commit, or add `at` and the commit after it. **unreadable** fails too: it
  isn't an address in a code span followed by `at` and a commit.
- **On a published file**, `check` lists each link that leaves `published/`, and each fails: it works on
  your site and dangles in someone else's copy. Make it absolute, or move what it points at into
  `published/`.
- **On a view**, the evidence is listed one reference per line, and the view itself fails if its first
  paragraph isn't a view: a page can't show one that doesn't start `**View (<whose>):**`.
- **On a plan**, a note says when its name is already another plan's in this repository, and what that
  does to its page. It doesn't fail, but choose another name before committing.

## The last line

`Every anchor resolved (12).`, or `1 of 12 anchors name something that isn't there.`, and the same for
citations and a view's references. Then the page the file will have on the site. The exit status
agrees with the last line: 0 when everything resolved, 1 when anything didn't.

The [profile](reading-the-site.md) on every site defines these statuses again for whoever reads the
pages, where an anchor's status is a property of the anchor.
