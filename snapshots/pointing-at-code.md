---
at: 6053337
---

# How a plan points at code

**View (Jeff and Claude):** an anchor names a file, a heading path, a symbol, or a file with a quote, and a quote is the default because it survives copying, line shifts and moves. A symbol goes further. It's checked against the real definitions an indexer reports at each commit, so it survives what quotes don't (a rewritten body, a renamed file), and when its quote drifts it falls back to the declaration. Indexers are separate programs, picked by the symbol's first word, so a language is added without touching phoropter. The cost is the toolchain: indexing an old commit needs that commit's tools. Committed indexes pay that cost once, for a plan's own commits.

**Read this when** writing an anchor and choosing between a quote and a symbol, adding a language, setting up a machine to index, or deciding whether to commit `.phoropter/index/`.

**How sure we are:** quotes carry nearly every anchor here and have held. Phoropter's own plans have 26 symbol anchors (12 plans, 2026-11-19 to 21, none since). All 26 symbols still exist, and the 9 whose quotes drifted fell back to their declarations, so symbols held up when used. That favors "Claude just doesn't reach for them" over "they add little". The cross-person trial (2026-12-12) adds one case from the other direction: a contributor in software-center, given only the issue, reached for four Roslyn symbol anchors unasked, in a repository that had none.

**Against:** the toolchain friction is real and was the trial's loudest cost. On the Windows trial, setting `PHOROPTER_INDEXERS` was the friction, and it took attention that other decisions needed (`snapshots/starting-a-repository.md`). Committed indexes cover a plan's own commits, but HEAD's index is in the local cache, so a reader without the indexer loses the "now" view, and `affected` misses symbol anchors.

**Not settled:** the TypeScript indexer still needs a clone (an npm package is the likely shape). Containers are for indexers only, never the binary (Jeff): a shim on `PATH` that runs `docker run` meets the contract, and `doctor` would offer it beside the native install. .NET and Java will each add a toolchain. C++ needs a configured build for scip-clang, so a parser-only indexer (tree-sitter) was Jeff's choice in a throwaway exploration, at the cost of `#ifdef`. Old commits that were never indexed have nothing yet.

**Evidence wanted:** whether Claude anchors symbols more when the indexer is right there (the Roslyn case says maybe), and a first newcomer setting up indexing from `doctor` alone.

**What it's for:** the choice between a quote and a symbol, made on evidence, and the indexing work after this, drafted against what's actually been learned.

- `plans/2026-10-31-seersucker.md › An indexer is a program that prints definitions as JSON`
- `plans/2026-10-31-seersucker.md › The scheme an anchor names picks its indexer`
- `` plans/2026-10-31-seersucker.md › First-party indexers live in `indexers/`, others are found on `PATH` ``
- `plans/2026-10-31-batik.md › Indexes are facts about commits, stored apart from pages`
- `` plans/2026-10-31-batik.md › `phoropter index` is the one command that writes into the repository ``
- `plans/2026-10-31-dimity.md › Name things as your language's SCIP indexer does, except where it loses information`
- `` plans/2026-11-19-tulle.as-built.md › A `go install`ed phoropter plus one more `go install` anchors Go symbols ``
- `plans/2026-11-19-grosgrain.as-built.md › Nobody needs the README to install the indexers`
- `plans/2026-12-12-tobralco.as-built.md`
    The contributor's unasked Roslyn anchors are in its findings.
- `indexers/README.md`
    The contract, written so an agent can build an indexer from it alone.
