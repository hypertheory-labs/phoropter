---
base: 6d02772
---

# Phoropter's commands, a reference doc, and `check`'s usage line says all it reads

The second of the docs damassin left for after it. Nineteen lines of `phoropter help` say what each
command does; nothing says when you'd reach for one, what it writes, or which reach outside the
repository, and the only fuller list is in phoropter's own `CLAUDE.md`, which is Claude's and no one
else's. Writing the list, Claude found `check`'s usage line out of date: it says "plan, as-built or
draft", and `check` has read snapshots since tabby and published files since percaline.

## Decision: "Phoropter's commands" is a published reference, grouped by when you reach for each
- where (new): `published/commands.md`
- where: `main.go`
- quote: `phoropter [path] [--at <commit>] [--port <n>]`

**Because (Claude):** someone with a task looks for the command by what they're doing, so the doc
groups them that way: every session (serving, `hello`, `url`, `ui`), writing plans (`check`, `symbols`,
`affected`, `guide`), setting up (`init`, `doctor`, `indexers`, `index`), sharing (`build`, `adopt`),
and the binary itself (`version`). Each says what it's for, its flags, what it writes if anything, and
whether it reaches outside the repository, since phoropter writes only what someone ran it to write
and reaches out only when someone runs it to. It's reference, not a how-to, so it isn't titled as a
question. Its skeleton is `phoropter help`, so no command is missed.

## Decision: `check`'s usage line names everything it reads
- where: `main.go`
- quote: `phoropter check <plan, as-built or draft>`

**Because (Claude, found writing the doc):** a usage line that undersells a command is how nobody
learns `check` reads a snapshot or a published file. It names all five: a plan, an as-built, a draft, a
snapshot, or a published file.

## Decision: Phoropter's index links it under "Looking things up"
- where: `docs/index.md › Looking things up`

**Because (Claude):** it's reference, beside the words.

## Guess: Nobody has to ask which command does something
**Disproved if:** before the next housekeeping round, someone (person or agent) asks how to do a
thing a command does, or reaches for a command that doesn't exist, when the doc would have said.
