# phoropter

Read code through the plans that shaped it. A person and an agent write a short plan
before each piece of work: what they decided, what they turned down, what they're
guessing, each with its reason and the code it's about. Phoropter turns a repository's
plans into a site where each decision sits beside its code, as it was then and as it is
now. The same pages are the API an agent reads, so the person and the agent see the
same picture.

Phoropter's own plans, as a site: [hypertheory-labs.github.io/phoropter](https://hypertheory-labs.github.io/phoropter/).

The plan format itself is in [`published/guide.md`](published/guide.md), and every site serves it at
`guide/`. This page is how to use phoropter on a repository of your own.

## Install

phoropter is one Go binary, with the terminal reader inside. You need git, and Go 1.25+
to build it.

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
port), and prints the address. `phoropter url` prints it again, from anywhere in the
repository. As commits land, the site follows `HEAD`. In a terminal, `h` + enter lists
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
   one at a time. Open it at `draft/` on the site, or in
   [phoropter-ui](https://github.com/hypertheory-labs/phoropter-ui). Annotate it there,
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
Phoropter reads only the draft and its notes there; the rest of `drafts/` belongs to
whatever tool you work in.

**Lenses:** a lens is your own subset of plans and entries, like "auth" or "what this
work should keep in mind": a title and one reference per line, in the syntax a plan's
`where:` uses, each optionally followed by a note. Lenses are the workshop's, not the
record's: phoropter-ui keeps them in `drafts/lenses/`, and phoropter doesn't read them.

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

This repository records its decisions as plans. `phoropter guide` prints the
format. The first plan, "How we work here" (the oldest in `plans/`, or
`drafts/plan.draft.md` until it converts), says how we work. Read both before
other work. While the first plan is still a draft, offer to work through it with the
person before anything else.
```

Only the pointer is pasted, so only the pointer can go stale, and it names nothing that
changes: the format comes from the binary, and the conventions from your own first plan.
If you pasted the longer block this section used to hold, replace it with the pointer
and run `phoropter init`.

## Reading it elsewhere

[phoropter-ui](https://github.com/hypertheory-labs/phoropter-ui) is a desktop reader for
the same site, and where lenses and annotating live. It reads the served pages and
nothing else, through the [profile](https://hypertheory-labs.github.io/phoropter/profile/).
The terminal reader that used to ship as `phoropter ui` is retired.

## Publishing

`phoropter build` writes the static site to `site/`. It holds plans and their code,
never drafts or notes. Publishing it, to GitHub Pages or anywhere static, is a seed in
`shelf/pages.md`.
