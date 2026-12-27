# phoropter

Read code through the plans that shaped it. A person and an agent write a short plan
before each piece of work: what they decided, what they turned down, what they're
guessing, each with its reason and the code it's about. Phoropter turns a repository's
plans into a site where each decision sits beside its code, as it was then and as it is
now. The same pages are the API an agent reads, so the person and the agent see the
same picture.

New here, and wondering what you're looking at? Start with
[`published/what-phoropter-is.md`](published/what-phoropter-is.md), which every site serves at `about/`.

Phoropter's own plans, as a site: [hypertheory-labs.github.io/phoropter](https://hypertheory-labs.github.io/phoropter/).

The plan format itself is in [`published/guide.md`](published/guide.md), and every site serves it at
`guide/`. This page is how to use phoropter on a repository of your own.

## Install

phoropter is one Go binary: the record, and the workshop the pair works in, served side
by side. You need git, and Go 1.25+ to build it.

```sh
go install github.com/hypertheory-labs/phoropter@latest
```

That binary anchors files and quotes, but not symbols, until it has an indexer. The Go
indexer installs the same way (below). For the TypeScript one, install from a clone:

```sh
git clone https://github.com/hypertheory-labs/phoropter.git
cd phoropter && go build -o bin/phoropter .
ln -s "$PWD/bin/phoropter" ~/.local/bin/phoropter   # any directory on your PATH
```

Check it with `phoropter help`. `phoropter guide` prints the plan format, and
`phoropter indexers` lists the languages it can index here. In a repository,
`phoropter doctor` says what this machine is missing for the languages its plans
anchor, and the command that would fix each. It runs none of them.

**Indexers**, for anchors on symbols (a class, a method) rather than files and quotes.
`phoropter doctor` says which of these a repository needs:
- **TypeScript:** in a clone, Node 24+ and `npm install` (it runs scip-typescript).
- **Go:** Go 1.25+, scip-go (`go install github.com/scip-code/scip-go/cmd/scip-go@latest`),
  and, outside a clone, `go install github.com/hypertheory-labs/phoropter/cmd/phoropter-index-scip-go@latest`.
- **C# / .NET:** install `phoropter-index-roslyn` on your `PATH`. It's a separate
  repository with an `install.sh`.
- **Anything else:** see [`indexers/README.md`](indexers/README.md) to write one.

None are needed to start. File anchors with a quote work in any language.

## Use it on your repository

```sh
cd ~/code/your-repo
phoropter init   # once: your first plan, as a draft, and what to tell your agent
phoropter
```

`phoropter init` prints what to do next. After that, `phoropter` finds the repository's
root, builds the site at `HEAD`, serves it on `http://localhost:4173/` (or the next free
port), and prints the address, and the workshop's, at `/s/`. `phoropter url` prints the
first again, from anywhere in the repository, and `phoropter ui` the second. As commits land, the site follows `HEAD`. In a terminal, `h` + enter lists
keys to rebuild, open the browser, print the address, or quit. Usually your agent runs
it, in the background, and one server lasts the session. With no plans yet, the home
page says how to start. After that it's short on purpose, since an agent reads it
first: the recent plans, the open guesses, and the ways in. Every plan is at `plans/`,
and every anchored file and symbol at `files/` and `symbols/`.

A day's loop:

1. **Before a piece of work, write a plan** in `plans/YYYY-MM-DD-<name>.md`. The date is
   the day you say "we're implementing this", and the name is any word that means
   nothing. Usually the agent writes it. Commit it before the work starts. The guide
   says what goes in it.
2. **When you want to think it through first, make it a draft:** `drafts/plan.draft.md`,
   one at a time. Read it at `draft/` on the site, and annotate it in the workshop (`/s/`),
   or in an editor that speaks the annotating agreement. Notes go in `drafts/plan.draft.notes.md`. When it's ready, the draft
   converts into a plan, and the draft and its notes are deleted.
3. **Do the work.**
4. **Write the as-built:** `plans/YYYY-MM-DD-<name>.as-built.md`, saying what changed
   from the plan, what was chosen along the way, and how each guess turned out.
5. **Later, when old plans matter to something new,** gather them in a lens, with what
   you think, and hand it over. Changing an old decision is a revisit: a new plan that
   cites the old one.

**`drafts/` in git:** ignore it if you work alone or as a pair on main. Commit it on a
branch when a teammate or a mentor should read a draft before anything is decided.
The record reads only the draft and its notes there; the rest of `drafts/` is the
workshop's (lenses and their notes), or whatever other tool you work in.

**Lenses:** a lens is your own subset of plans and entries, like "auth" or "what this
work should keep in mind": a title and one reference per line, in the syntax a plan's
`where:` uses, each optionally followed by a note. Lenses are the workshop's, not the
record's: the workshop at `/s/` keeps them in `drafts/lenses/`, and the record's pages
never show them.

**What bears on a file or a change:** `phoropter affected <file>…` lists every plan
entry anchored in those files, symbol anchors included, and `phoropter affected --since
main` lists the entries your change touches, uncommitted edits included. It prints a
list in a lens's syntax, oldest plan first; `--out <file>` saves it.

**Symbol anchors:** `phoropter symbols <file>` lists a file's symbols, ready to paste
into a plan's `where:`. When plans anchor symbols, run `phoropter index` and commit
`.phoropter/index/`. Then the plans' anchors still resolve after the toolchain that could
index those old commits is gone.

## Tell your agent

Your repository's agent won't know about any of this unless its instructions say so.
`phoropter init` writes your repository's first plan, "How we work here", as a draft:
the conventions this README used to list (when to write a plan, when a draft goes up,
who runs the server, lenses, no veto), each as a Decision with phoropter's default.
You and your agent work that draft like any other, and change what doesn't suit you.
In a new repository (a few commits, a few files), the draft says so, and suggests that
the next plan be how the project builds; `init` says which kind it saw.

It also prints a pointer to paste into `CLAUDE.md` (or `AGENTS.md`). It doesn't edit
them itself:

```markdown
## Plans (phoropter)

This repository records its decisions as plans. Run `phoropter hello` before other
work: it says how we work here, how the person you're working with works, and what's
come due. `phoropter guide` prints the format. While the first plan is still a draft,
offer to work through it with the person before anything else.
```

Only the pointer is pasted, so only the pointer can go stale, and it names nothing that
changes: the format comes from the binary, the conventions from your own first plan and its
view, and each person's ways from their own `how-i-work.md`.
If you pasted the longer block this section used to hold, replace it with the pointer
and run `phoropter init`.

## The workshop

Served, phoropter also serves the workshop at `/s/`: the app the pair works in, with
sessions and lenses, the draft and its notes, views to tend, and code at any commit, all
from the keyboard. It writes only into `drafts/` and its settings file
(`~/.config/phoropter/settings.json`), and reads the repository through git without
changing it. The record's pages never link to it, so the terminal says where it is.
`phoropter --no-workshop` serves the record alone. It came from phoropter-ui, whose
repository is now the archive of how it was made.

Anything else can read the same site: every page is HTML with link relations and
microdata, defined by the [profile](https://hypertheory-labs.github.io/phoropter/profile/).
The terminal reader that used to ship as `phoropter ui` is retired; `phoropter ui` prints
the workshop's address now.

## Publishing

`phoropter build` writes the static site to `site/` (`--out` for elsewhere). It holds
plans and their code, never drafts, notes or the workshop. The guide's "Publishing the
site" section says how to put it on GitHub Pages or any static host, with a workflow.

## Working on phoropter itself

In a clone:

```sh
go build -o bin/phoropter .        # the binary, the workshop's client embedded
go test -count=1 ./...             # everything; -count=1, since many tests read git
./bin/phoropter                    # serve phoropter's own plans, and the workshop
```

The tests need nothing beside this repository: they build what they read from its own
history or from repositories they write.

The workshop's client is TypeScript in `ui/` (React and Vite, run with Deno 2). The
binary embeds its build, `ui/dist/`, which is committed, so `go install` needs no build
step and no Deno. To change the client:

```sh
./bin/phoropter &                  # the record and the workshop's endpoints
cd ui && deno task dev             # /s/ with hot reload, everything else passed to phoropter
```

Open the address Vite prints. If phoropter isn't on port 4173, set `PHOROPTER` to its
address. When the change is done, `deno task check`, `deno task test` and `deno task build`
in `ui/`, then `go build` again, and commit `ui/dist/` with the change. A running
`phoropter` keeps serving the client it was built with until it's restarted.
`ui/README.md` says the same, beside the code.
