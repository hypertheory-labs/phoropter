---
at: 49786b2
---

# Writing

**View (Claude, not yet read by Jeff):** nothing writes plans or git, and every other write is named: which file, who writes it, and the guard that makes it safe. The site was never a place to write because truth stays in git and markdown, and every write since has kept to that by naming itself: the TUI writes only a draft's notes, and only when the draft on disk is the draft it read; `+` appends a line to a lens and never edits one; `index` and `init` write into the repository only because someone ran them to.

Taken from the lens "How phoropter thinks about writing", gathered when Jeff asked "bring me up to speed on our write story" before deciding whether the page may write. The first entry has no anchor, so `affected` can't find it: it was found with `git log -S` on the home page's "Nothing here is written to".

- `plans/2026-10-30-gimlet.md › Read-only`
    The origin. Its reason is narrower than its title: truth stays in git and markdown.
- `plans/2026-10-31-loden.md › Converting a draft writes the plan and removes the draft`
    "Phoropter only reads": converting is the pair's act, not the tool's.
- `` plans/2026-10-31-batik.md › `phoropter index` is the one command that writes into the repository ``
    A build never writes into what it reads; a command run on purpose may.
- `` plans/2026-10-31-batiste.md › The TUI writes only `plan.draft.notes.md` ``
    The first named write: the annotator doesn't edit the file it annotates.
- `plans/2026-10-31-batiste.md › It writes only when the draft on disk is the draft on the page`
    The guard a page that writes would need too, already worked out for the TUI.
- `plans/2026-10-31-batiste.md › Converting the draft from the TUI`
- `` plans/2026-10-31-tarlatan.md › The draft, its notes, and requests on landed plans live in `drafts/` ``
- `` plans/2026-10-31-tarlatan.md › In the TUI, `a` on a landed plan writes a request ``
- `` plans/2026-11-01-percale.md › `+` adds what you're on to a lens ``
- `` plans/2026-11-01-lawn.md › `+` adds after the last item and its notes ``
- `` plans/2026-11-20-chambray.md › `--out <file>` writes it, and without it, it prints ``
- `` plans/2026-11-19-muslin.md › `phoropter init` writes the first plan as a draft, on purpose ``
- `tui/notes/notes.go`
    quote: `if hex.EncodeToString(sum[:]) != pageSHA256 {`
    The guard itself, in code: the TUI writes only when the draft's sha256 is the one the page gave.

What this view doesn't cover yet: who may write from a browser. If the page ever writes, retaking this snapshot is the first test of whether snapshots work: name the file, the writer, and the guard.
