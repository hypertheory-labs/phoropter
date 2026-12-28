# phoropter

Working name: the optometrist's "one, or two?" device. A tool that lets a person and
an agent read code through the plans that shaped it. The thinking happens in
`~/Projects/aide`; this repo is the product. The point is the person's understanding
keeping pace with the work, not coverage.

## Plans (phoropter)

This repository records its decisions as plans. Run `phoropter hello` before other
work: it says how we work here, how the person you're working with works, and what's
come due. `phoropter guide` prints the format. While the first plan is still a draft,
offer to work through it with the person before anything else.

How we work here is `snapshots/how-we-work.md`, taken from the first plan,
`plans/2026-12-26-homespun.md` (reconstructed from this file on 2026-12-26). Read the
view whole at a session's start; what it says isn't repeated below. How Jeff works is his
`~/.config/phoropter/how-i-work.md`, which hello prints. This file holds the rest: how
this code is laid out and run, and what's only Claude's.

## Only Claude's

- **Run checks as `./bin/phoropter`**, never the `phoropter` on PATH: an older `go install`
  copy under mise's Go comes first there (buckram: it found 3 entries of 79).
- **A plan's name** is checked before writing it: `ls plans ../software-center/plans
  ../help-desk/plans | grep -c -- "-<name>\."` and phoropter-ui's plans at `fe1c849`
  (`gh api repos/hypertheory-labs/phoropter-ui/contents/plans?ref=fe1c849`), all zero.
  A quote holding backticks needs a double-backtick span.
- **Lens files:** each reference a bullet, `` - `<where: reference>` ``, with any note
  indented under it; a plain line is prose. Phoropter doesn't serve or check them
  (barathea). A dummy draft for Jeff is `cp testdata/dummy.draft.md drafts/plan.draft.md`,
  removed when he's done.
- **Commits** end `Plan: plans/<file>.md` (on the plan's, its work's and its as-built's),
  then the co-author line. help-desk and software-center take no `Plan:` trailers.
- **This file is Claude's**: Jeff doesn't edit it, and Claude edits it without asking. Keep
  it short and true for the next session. A habit that's the team's goes in a plan that
  revisits homespun, and its view is retaken, not here.

## The code

- **The plan format is phoropter's**, and `published/guide.md` states it (buckram); every
  site serves it at `guide/`. Read it before writing a plan or changing how phoropter reads
  them. A format change is a phoropter plan, and the guide changes in the same work. Aide's
  format plans (lanyard, grommet, bodkin, awl) are history, not the rules.
- **Phoropter's docs on working this way are `published/`** (damassin): the guide is the contract,
  and its how-tos are docs beside it. The binary embeds everything in `published/`, ordered by
  `docs/index.md`, so every site serves them at `phoropter/<name>/` (the guide at `guide/`, "What
  phoropter is" at `about/`). A new one is a published file and a link in the index; link between
  them relatively (`housekeeping.md`), and keep their links inside `published/`.
- **Phoropter is the record; the workshop is beside it, at `/s/`** (barathea, reworded by
  serge; a premise). The record reads only the draft and its notes in `drafts/`; lenses,
  annotating and notes on old plans are the workshop's (`internal/workshop/`, `ui/`). The
  line is held by the browser: record pages carry `script-src 'none'; form-action 'none';
  frame-src 'none'`, `/s/` can't be framed, `/api/` needs the page's token, and the record
  never links into `/s/` or imports `internal/workshop`. A built site carries the docs' reader
  at `s/` (aerophane): the same client with no token, so `ui/src/app/reader.ts`'s `reading` is true,
  it calls no `/api/`, and it draws only the docs. `internal/reader` writes it, a page per doc
  address that names its record page relative to itself; `deno task smoke:reader <repo>` builds a
  site, serves it under a path and walks it. Anything new that calls `/api/` checks `reading`.
- **Product and record** (bombazine, a premise): code, docs (`docs/`, anywhere; kasuri) and `published/` are product
  and hold no anchors; plans, as-builts and views are record and ground them. Phoropter
  reaches outside the repository only when someone runs it to. Publishing (`published/`), adopting
  (`phoropter adopt`, `adopted/`), citing (`cites:`) and the two facing views all exist;
  software-center and help-desk are the fixtures they were first used on (help-desk's
  zephyr), and either repository is free to use that way, its code excepted.
- **Norn is gone** (madapolam): it was inspiration, and phoropter does what it did for us
  (publishing, adopting). Don't bring norn paths or tooling back.
- **Test data:** the tests need nothing beside this repository (doupioni retired the
  mock-control golden pages; mock-control is a class library whose plans phoropter was
  first built against, and its clone may sit one level up). For reading by hand, aide's
  `plans/`, which are mostly plan-to-plan anchors.
- **phoropter is Go, one binary** (organdy): `main.go` is the command, `internal/site/` is
  the record (plans, resolution, the store, indexers, rendering, the dev server), and
  `internal/workshop/` is the workshop's back end (serge). The client is TypeScript in
  `ui/` (React, Vite, Deno): after changing it, `deno task build` there and commit
  `ui/dist/` with the change, since `go install` embeds it and runs no build. `deno task
  dev` in `ui/` serves `/s/` with hot reload in front of a running `phoropter`. Before
  committing client work, `deno task smoke <url>` against a running `phoropter`: it drives a
  headless Chrome through Playwright's library, fails on a thrown error (crash), and walks the
  trail by keys (grogram), so a crash or an unreachable list isn't Jeff's to find. The client's
  seams (the solid-ground sprint): a column's kind is `kindOf` (calendered), a stop is `asStop`
  and a key's act `act(...)` from `app/stops.ts` (drabbet), keys are the table in
  `app/keymap.ts`, rebindable in settings' `"keys"` (genappe), and the session lives in
  `renderers/session/` (bolting). phoropter-ui's
  repository is the archive, read-only; cite it at `fe1c849`. The TUI is retired. The only
  other TypeScript is the TypeScript indexer, which is Node because scip-typescript is. `testdata/golden/` holds sites the Node
  version built, and the Go version must match them in microdata.
  `internal/microdata` is a plain WHATWG parser (from the TUI) that the golden test reads with.
- **The command** (batik): `phoropter` in any repository serves it (port 4173, or the
  next free one; `phoropter url` prints where), `phoropter build` writes the static
  site (`--timings` says where its time went, for a guess about speed: lustring), `phoropter index` writes the indexes plans need into `.phoropter/index/`, to commit. Served at HEAD, it follows HEAD, and when HEAD can't be built every page says so (taffeta); at a terminal it has a
  key menu (`h` + enter), and in the background it reads nothing (poplin).
  `phoropter init` writes a repository's first plan, "How we work here", as a draft from
  `init.md` (muslin), in a new repository's form when it has few commits and files (gingham). `phoropter guide` prints the guide with no server, `phoropter
  indexers` lists what this machine can index and where each was found, and `phoropter
  doctor` says what's missing for a repository and the fix for each, running nothing
  (grosgrain; indexers report their own needs in `--describe`). `phoropter version`
  (or `--version`) prints the binary's version with no repository or server, and a path
  argument that isn't there is an error, not the repository around you (georgette). `phoropter
  check <plan, as-built or draft>` prints each anchor's status from the working tree and
  exits 1 if one names nothing; run it before showing a draft or committing a plan or
  as-built. `phoropter url <plan file>` prints that plan's page (crepe). `init`'s draft
  and committed indexes are the only writes into a repository, each only when run on
  purpose. Other indexes are cached in `~/.cache/phoropter/`.
  `go install github.com/hypertheory-labs/phoropter@latest` installs it; here,
  `go build -o bin/phoropter .`, and Jeff's `~/.local/bin/phoropter` is a symlink to
  `bin/phoropter`. An older `go install` copy under mise's Go comes first on PATH here, so
  run checks as `./bin/phoropter` (buckram: the PATH copy found 3 entries of 79). A binary built in this repository finds `indexers/` by walking up
  from itself; anywhere else, indexers come from `PATH`.
- **Indexers** (seersucker) are programs in `indexers/` (TypeScript, Go), or on `PATH` as
  `phoropter-index-<scheme>`; a symbol's first word picks one. `indexers/README.md` is
  the contract, written so an agent can build one from it alone. `phoropter symbols
  <file>` lists symbols to anchor (and says why when there are none), and `phoropter index --check <dir>` tests an
  indexer. The Go one's code is `cmd/phoropter-index-scip-go/`, in phoropter's module, so `go
  install` puts it on `PATH` (tulle); `indexers/go/indexer.json` runs it in a clone. It
  needs Go 1.25+ and scip-go, which moved to
  `github.com/scip-code/scip-go` (`go install …/cmd/scip-go@latest`); it reads 0.1 and
  0.2 alike.
- **Running:** `go test ./...` runs everything, the golden comparison included, with
  nothing needed beside this repository (doupioni). A skipped test still reports `ok`, so
  read `-v` before saying something passed. Gate a
  commit on `go test -count=1 ./...`: many tests read git, which the test cache can't
  see, and a cached pass hid a failing test from organdy to poplin.
  `phoropter ../mock-control --at 90c65b9` serves mock-control's older plans. `npm
  install` is only for the TypeScript indexer.
