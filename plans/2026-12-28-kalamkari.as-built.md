---
head: f067895
---

# As built: phoropter's commands

As planned, with one more commit than the plan's work: `main.go`'s own comment had the same out-of-date line for `check` as its usage did, and says all five now. `published/commands.md` groups every command `phoropter help` prints by when you'd reach for it, says what each writes and whether it reaches out, and every site carries it under "From phoropter", in "Looking things up". Each section rests on the plans that decided its commands.

## Chose: The commands doc, Every session: serving, hello, url and ui
- where: `published/commands.md › Every session`
- quote: `follows HEAD, rebuilding in the background when a commit lands`
- where: `` plans/2026-10-31-batik.md › `phoropter` with no arguments serves the repository you're in ``
- where: `plans/2026-10-31-batik.md › The port is 4173, or the next free one`
- where: `plans/2026-11-01-poplin.md › A key menu when the server runs in a terminal, as Vite has`
- where: `` plans/2026-12-26-vicuna.md › `phoropter hello` is the first thing run in a session, by an agent or a person ``
- where: `` plans/2026-12-08-crepe.md › `phoropter url <plan file>` prints that plan's page ``
- where: `` plans/2026-12-21-serge.md › `phoropter` says where the workshop is, and `--no-workshop` serves without it ``

**Because (Claude):** batik, poplin, vicuna, crepe and serge, each where the command was decided.

## Chose: The commands doc, Writing plans: check, symbols, affected and guide
- where: `published/commands.md › Writing plans`
- quote: `prints the status of every anchor in a plan, an as-built, a draft, a`
- where: `` plans/2026-12-08-crepe.md › `phoropter check <file>` prints each anchor's status, and fails if any wasn't found ``
- where: `` plans/2026-12-08-crepe.md › For a draft, `check` lists what's already been said at each anchor ``
- where: `` plans/2026-10-31-seersucker.md › `phoropter symbols <file>` lists the symbols defined in a file ``
- where: `` plans/2026-11-20-chambray.md › `phoropter affected <file>…` lists every entry anchored in those files ``
- where: `` plans/2026-11-20-chambray.md › `--since <ref>` lists the entries a change touches ``

**Because (Claude):** crepe, seersucker and chambray; check's reach to views and published files is tabby's and percaline's, now in its usage line.

## Chose: The commands doc, Setting up: init, doctor, indexers and index
- where: `published/commands.md › Setting up`
- quote: `which it never`
- where: `` plans/2026-11-19-muslin.md › `phoropter init` writes the first plan as a draft, on purpose ``
- where: `` plans/2026-11-19-muslin.md › `init` prints a pointer to paste, and doesn't edit `CLAUDE.md` ``
- where: `` plans/2026-11-19-grosgrain.md › `phoropter doctor` reports, and runs nothing ``
- where: `` plans/2026-11-01-poplin.md › `phoropter indexers` lists what this machine can index ``
- where: `` plans/2026-10-31-batik.md › `phoropter index` is the one command that writes into the repository ``
- where: `` plans/2026-10-31-seersucker.md › `phoropter index --check` tests an indexer against the contract ``

**Because (Claude):** muslin, grosgrain, poplin, batik and seersucker.

## Chose: The commands doc, Sharing: build and adopt
- where: `published/commands.md › Sharing`
- quote: `workshop or a draft, into`
- where: `` plans/2026-10-31-batik.md › `phoropter build` writes the static site, as `build.ts` does ``
- where: `` plans/2026-12-20-holland.md › `phoropter adopt <url> [name]` copies a published thing in ``
- where: `` plans/2026-12-20-holland.md › `phoropter adopt --check` asks each source whether it has moved on ``

**Because (Claude):** batik and holland.

## Chose: The commands doc, The binary: version, and a path that isn't there
- where: `published/commands.md › The binary`
- quote: `prints this binary's version, with no repository and no`
- where: `` plans/2026-12-08-georgette.md › `phoropter version` and `--version` print the version and exit ``
- where: `plans/2026-12-08-georgette.md › A path argument that doesn't exist is an error, saying it isn't a command either`

**Because (Claude):** georgette.

## Chose: The commands doc, What writes, and what reaches out
- where: `published/commands.md › What writes, and what reaches out`
- quote: `Phoropter writes only what someone ran it to write`
- where: `snapshots/writing.md`
- where: `premises.md`
- quote: `**Phoropter reaches outside the repository only when someone runs it to.**`

**Because (Claude):** the writing view, and the premise.

## Answered: Nobody has to ask which command does something
**Answer (Claude):** not tested. It waits for the next housekeeping round.
