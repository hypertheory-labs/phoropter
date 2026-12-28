# Phoropter's commands

Every command, grouped by when you'd reach for it. `phoropter help` prints the short form. Most read
and print; the few that write say what, and only `adopt` reaches outside the repository. A `[path]`
is the repository to work on, the one you're in when it's left out; a path that isn't there is an
error, never the repository around you.

## Every session

**`phoropter [path]`** serves the repository: the record at `/`, and the workshop at `/s/`. It picks
port 4173, or the next free one, and follows HEAD, rebuilding in the background when a commit lands.
In a terminal it has a key menu (`h` and enter); started in the background, by an agent, it reads
nothing from the terminal.
- `--port <n>`: a port of your own.
- `--at <commit>`: serve the record as it was at that commit.
- `--no-workshop`: the record alone.

**`phoropter hello [path]`** is the first thing to run in a session, by an agent or a person: how we
work here, how you work, the docs here, what's come due, and where the site is served. It writes
nothing.

**`phoropter url [path]`** prints the address a running server is serving this repository at, and
**`phoropter url <plan file>`** prints that plan's page. Neither starts a server.

**`phoropter ui [path]`** prints the workshop's address. The record never links to the workshop, so
this is how to find it again.

## Writing plans

**`phoropter check <file>`** prints the status of every anchor in a plan, an as-built, a draft, a
snapshot or a published file, read from the working tree, and exits 1 if one names something that
isn't there. Run it before showing a draft and before committing a plan, an as-built or a view. On a
draft it also says what's already been said at each place, and which views rest on it; on a published
file, whether any link would dangle in someone else's copy. It reaches nothing outside: a citation is
listed as another repository's, never fetched.

**`phoropter symbols <file>`** lists the symbols defined in a file, each ready to paste into a
`where:`, or says why there are none (usually a missing indexer, and `doctor` says which).
- `--scheme <scheme>`: an indexer other than the one the file's language picks.

**`phoropter affected <file>…`** lists every plan entry anchored in those files, symbol anchors
included, which a search of `plans/` for the file's name misses. **`phoropter affected --since
<ref>`** lists the entries a change since `<ref>` touches, uncommitted edits included: what to read
before you edit, or after.
- `--out <file>`: write the list there, as a lens; without it, it prints.

**`phoropter guide`** prints the guide to writing plans, with no server.

## Setting up

**`phoropter init [path]`** writes a repository's first plan, "How we work here", as a draft in
`drafts/plan.draft.md`, and prints the pointer for your agent's instructions file, which it never
edits itself. It needs a commit first, since a plan's `base:` is one, and it leaves a draft that's
already up alone. It writes nothing else.

**`phoropter doctor [path]`** says what this machine lacks for this repository (an indexer, a
toolchain) and the command that fixes each. It runs none of them.

**`phoropter indexers`** lists the indexers this machine has and where each was found.

**`phoropter index [path]`** writes the indexes a repository's plans need into `.phoropter/index/`,
for the plans' own commits, to commit: then a site builds anywhere without the indexers.
- `--at <commit>`: index as of that commit.

**`phoropter index --check <program or indexer dir>`** tests an indexer against its contract,
`indexers/README.md`.

## Sharing

**`phoropter build [path]`** writes the static site, the same record the server serves without the
workshop or a draft, into `site/`, with the docs' reader at `s/`: the docs drawn as the workshop draws
them, reading only.
- `--out <dir>`: somewhere else.
- `--no-reader`: leave the reader out.
- `--at <commit>`: the record as it was at that commit.
- `--timings`: where the build's time went, printed after.

**`phoropter adopt <published page> [name]`** copies another repository's published thing into
`adopted/`, from the commit its site was built at, and adds a line to `adopted/sources.md` saying where
it came from. The name is yours to give when two would clash. It reaches outside the repository: you
ran it to. [How do we share a document with another repository?](sharing-a-document.md) walks it.

**`phoropter adopt --check`** asks each copy's publisher whether it's moved on since, and writes
nothing.

## The binary

**`phoropter version`**, or `--version`, prints this binary's version, with no repository and no
server.

## What writes, and what reaches out

Phoropter writes only what someone ran it to write: `init`'s draft, `index`'s indexes, `build`'s site,
`adopt`'s copies and their sources, and a file named with `--out`. Everything else reads. Other
indexes are cached in `~/.cache/phoropter/`, outside the repository. Only `adopt` fetches anything, and
only when it's run.
