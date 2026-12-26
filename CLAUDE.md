# phoropter

Working name: the optometrist's "one, or two?" device. A tool that lets a person and
an agent read code through the plans that shaped it. The thinking happens in
`~/Projects/aide`; this repo is the product. The point is Jeff's understanding keeping
pace with the work, not coverage.

- **Premises:** `premises.md` is the ground this project lives in (Jeff's word, both
  senses). Read it at the start of a session; changing one is a conversation first.
- **Plans:** `plans/YYYY-MM-DD-<name>.md`, committed before the work and never edited
  after. The name must be new: `ls plans | grep -- -<name>.md` first (habutai was used
  twice; kersey). Phoropter owns the format, and `published/guide.md` states it (published, buckram); every site serves it at
  `guide/`. Read it before writing a plan or changing how phoropter reads them. A
  format change is a phoropter plan, and the guide changes in the same work. Aide's
  format plans (lanyard, grommet, bodkin, awl) are history, not the rules.
- **A plan lands whole.** If it would leave a gap that only a later plan fills, reorder
  them or merge them. Two plans that only work together are a distributed transaction
  (Jeff); the index store was shelved until the `phoropter` command's plan for that.
- **Changing your mind about an earlier plan is a revisit**: its own plan, with
  `revisits:`, asked in that plan's frame, saying what moved.
- **Drafts:** `drafts/plan.draft.md`, one at a time, as the guide says (`drafts/` is
  gitignored here; we work on main). Put one up when you're unsure or the understanding looks thin, or when Jeff asks to see every
  plan for a session. Never an approval gate; silence means proceed. Most work just
  goes. Run `phoropter` (`npx phoropter`, from anywhere in the repo) and it's at `draft/`; Jeff
  annotates in nvim. Convert when confident, and delete the draft and its notes.
  When Jeff asks for a dummy draft to look at, `cp testdata/dummy.draft.md drafts/plan.draft.md`
  (tacos), and remove it when he's done.
- **End of day:** when something's half-formed, leave it as the draft, so the next day
  (and the next context) starts from a decision in progress, like a failing test left
  before stepping away (Jeff). An invitation, not a quota: a day with nothing open ends
  without one.
- **Start with `./bin/phoropter hello`** (vicuna): how we work here, how Jeff works
  (`~/.config/phoropter/how-i-work.md`, his), and what's come due, which covers the two
  checks below.
- **Redecorating:** at the start of a session, look at commits since the last one with a
  `Plan:` trailer. Unplanned ones that `affected --since` says touch anchored ground are
  worth one friendly line ("you redecorated: these entries"), and an offer to write the
  plan afterwards, sourced as reconstructed. Shelf and notes commits don't count.
- **Phoropter is the record; the workshop is beside it, at `/s/`** (barathea, reworded by
  serge; a premise). The record reads only the draft and its notes in `drafts/`; lenses,
  annotating and notes on old plans are the workshop's (`internal/workshop/`, `ui/`). The
  line is held by the browser: record pages carry `script-src 'none'; form-action 'none';
  frame-src 'none'`, `/s/` can't be framed, `/api/` needs the page's token, and the record
  never links into `/s/` or imports `internal/workshop`. When Jeff hands over a lens saying old plans matter now, read
  it before other work and answer in kind: a revisit if their ground moved, a citation in
  the current draft, or a reply. Never edit a landed plan.
- **Product and record** (bombazine, a premise): code, guides and `published/` are product
  and hold no anchors; plans, as-builts and views are record and ground them. Phoropter
  reaches outside the repository only when someone runs it to. Publishing (`published/`), adopting
  (`phoropter adopt`, `adopted/`), citing (`cites:`) and the two facing views all exist;
  software-center and help-desk are the fixtures they were first used on (help-desk's
  zephyr), and either repository is free to use that way, its code excepted.
- **Housekeeping** (Jeff, 2026-12-22): "we should do some housekeeping" means a clean-up round
  done as plans, and then retaking `snapshots/housekeeping.md`: its take is that round's tour,
  in reading order, and it carries every deferral still standing with the round it's from. How
  far behind it is counts the plans since the last round. It also watches (Jeff, 2026-12-23: "a
  snapshot of the guesses and maybe declines that we want to watch"): a guess says how it's
  checked, a period ("after a week") or a command, and a round runs the commands, asks Jeff
  the use ones in one batch, and answers them in one plan. At a session's start, with the
  redecorating check, say in one line if the view is over a week old or guesses have come due.
- **The shelf:** `shelf/` holds seeds for later (many from the TUI's old brief); restate
  a seed into a draft when it's picked up, and delete it then.
- **Norn is gone** (madapolam): it was inspiration, and phoropter does what it did for us
  (publishing, adopting). Don't bring norn paths or tooling back.
- **When you refer to a plan in prose, say what it's about**, not just its name. A
  sentence made of plan names reads as Dr. Seuss.
- **Test data:** the tests need nothing beside this repository (doupioni retired the
  mock-control golden pages; mock-control is a class library whose plans phoropter was
  first built against, and its clone may sit one level up). For reading by hand, aide's
  `plans/`, which are mostly plan-to-plan anchors.
- **The rels and microdata are a public API.** The profile defines them, and readers
  other than a browser depend on them. Renaming one breaks someone; it's a plan, not a
  tidy-up.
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
- **`Plan:` trailers** (from 2026-11-20): a commit doing a plan's work ends with
  `Plan: plans/<file>.md` above the co-author line; the plan's own commit and its
  as-built's too. One reader so far (`affected`, for a removed quote); `snapshots/trailers.md` says
  the rest. A plan name in the subject is not a trailer: on 2026-12-11 seven plans' work
  went without one.
- **Before editing a file, run `phoropter affected <file>`** (chambray), not grep: it
  finds symbol anchors too, and prints the entries as a lens. Before committing,
  `phoropter affected --since HEAD` lists the entries the change touches.
- **Claude commits; Jeff pushes.** This file is Claude's: Jeff doesn't edit it, and Claude edits it without asking. Keep it
  short and true for the next session.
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
- **Lenses** (percale): a reader's own subsets of plans in `drafts/lenses/<name>.md`: each
  reference a bullet, `` - `<where: reference>` ``, with any note indented under it; a plain line
  is prose, not an item. Phoropter no longer serves or checks them
  (barathea). Use them here anyway: when Jeff names a lens, read the file; when a request
  runs into earlier Declines, gather them in a lens instead of arguing, then do what he
  decides. A lens builds a context where none exists. Nothing tracks its state.
- **The bulletin board** (a pair convention, being tried; 2026-12-12). `drafts/lenses/`
  also holds what flavors the work without being the project's. Sort by "when the work
  ends, what happens to this?" A **specimen** (someone's note, a runbook) or a **hold**
  (a constraint on the work) dies with it: its own file, first line "Pinned for <work>",
  deleted by that work's as-built, never anchored at; a draft restates what matters in
  it and cites it. A **magnet** persists, watching: a question we might one day
  take a view on, in `drafts/lenses/magnets.md`, with what's been noticed under it and
  what would answer it. A new noticing goes under the question it feeds, not on a list
  (Jeff: they were turning into a backlog). A magnet ends as a view, a plan, or nothing.
  No bullets in it: a lens reads every bullet as a reference. A **view** is the project's, so
  it's a committed snapshot. What's committed follows whose it is, which is why the
  shelf (committed magnets) should leave the repository eventually, after an audit.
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
