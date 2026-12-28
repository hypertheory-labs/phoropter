# How do I anchor at a symbol?

Most anchors are a file and a quote, and should be: a quote survives copying, line shifts and moves,
and needs nothing but the file. A symbol anchor names a function, type or method by its full name
instead, and phoropter finds it by asking an index where it's defined at each commit. [The
guide](guide.md) says what an anchor is, under "Anchors". This is when a symbol is worth it, and how.

## When a symbol is worth more than a quote

- **The claim is about the whole thing.** "This function decides who may approve" is about the
  function, not one line of it. A symbol shows the whole definition on the record's pages, then and
  now.
- **It may be rewritten.** A quote is lost when the line it quotes is rewritten; a symbol isn't, as
  long as the function keeps its name.
- **It may move.** A quote's file can be renamed and phoropter traces it; a symbol is simply found
  wherever its definition is now.

A quote is still right for a single line, a constant, a comment, or a file in a language with no
indexer here.

## Getting the symbol right

Don't type it. `phoropter symbols <file>` lists every symbol defined in a file, with its lines, ready to
paste:

```
33–43      scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/DocsNav#indexOf().
```

Paste the name into a `where:`. It has backticks in it, so it goes in a double-backtick span:

```markdown
- where: `` scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/DocsNav#indexOf(). ``
```

The first word, the **scheme** (`scip-go`, `scip-typescript`), picks the indexer. If `symbols` lists
nothing, it says why; usually the indexer is missing, and `phoropter doctor` says which.

## A quote under it

A `quote:` under a symbol anchor centres the page on one line of the definition, the one your reason
is about. If that line is later rewritten, the page falls back to showing the declaration: the symbol
is still there, even if the line isn't. `phoropter check` resolves both at the plan's `base:`, so copy
the quote from the code as it is when you write the plan.

## What a machine needs

An indexer for the language, run at each commit an anchor is read at.

- **Which ones it has:** `phoropter indexers` lists the indexers this machine can run and where each
  was found. `phoropter doctor` says what this repository's plans need that the machine lacks, and the
  command for each; it runs none of them.
- **Where they come from:** phoropter's own (Go and TypeScript) are in `indexers/` in a clone of
  phoropter, found from a binary built there or from `PHOROPTER_INDEXERS`; any other is a program on
  `PATH` named `phoropter-index-<scheme>`. The Go one also installs with `go install`, beside
  `scip-go`.
- **Committed indexes:** `phoropter index` writes the indexes for a repository's plans' own commits
  into `.phoropter/index/`, to commit. Then anyone builds the site, or reads the plans, without the
  indexer. HEAD's index is cached outside the repository, in `~/.cache/phoropter/`, so the newest code
  still needs the indexer where the site is built; without it, a symbol's page says it's not in the
  index, and nothing fails.
- **Without one:** an anchor whose package couldn't be indexed has the status `no-index`: unknown, not
  missing, so it doesn't fail `check` ([What do check's messages mean?](check.md)).

`phoropter affected <file>` lists symbol anchors in a file too, which a search of `plans/` for the
file's name misses.

## Adding a language

An indexer is a small program that runs a language's indexing tool and prints definitions: symbol, file
and lines. `indexers/README.md`, in phoropter's repository, is its contract, written so it can be built
from that alone, and `phoropter index --check <dir>` tests one against it. Some languages need a full
toolchain to index (a configured build, an SDK), and that cost falls on every machine that reads their
plans, which is when committed indexes earn their place.
