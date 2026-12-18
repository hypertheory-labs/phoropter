---
at: 44c7185
---

# Phoropter writes only what someone ran it to write

**View (Claude, retaken after barathea, not yet read by Jeff):** nothing writes plans or git, and phoropter writes only what a person ran a command to write: `init`'s draft, `index`'s committed indexes, and a file named with `--out`. Every other write belongs to the workshop. The TUI's writes (a draft's notes, a landed plan's notes, a line added to a lens) retired with it, and phoropter-ui makes those writes now, under its own plans and guards. So the old rule, "every write is named: which file, who writes it, and the guard", still holds, but phoropter now has almost none to name.

Read this when someone proposes that phoropter, or a page it serves, should write something, or asks "where do notes and lenses get written?"

How sure we are: the commands are few and each is a plan. The workshop's side isn't phoropter's to vouch for: the guard that kept a note off a moved draft is phoropter-ui's now (its `server/annotate.ts`), resting on the hash phoropter's draft page gives.

What it's for: a fixed answer to "may phoropter write this?" The premise barathea added answers most of it, so this view may end by being folded into the guide.

- `plans/2026-10-30-gimlet.md › Read-only`
    The origin. Its reason is narrower than its title: truth stays in git and markdown.
- `plans/2026-10-31-loden.md › Converting a draft writes the plan and removes the draft`
    "Phoropter only reads": converting is the pair's act, not the tool's.
- `` plans/2026-10-31-batik.md › `phoropter index` is the one command that writes into the repository ``
    A build never writes into what it reads; a command run on purpose may.
- `` plans/2026-11-20-chambray.md › `--out <file>` writes it, and without it, it prints ``
- `` plans/2026-11-19-muslin.md › `phoropter init` writes the first plan as a draft, on purpose ``
- `plans/2026-12-18-barathea.md › A premise says where the line is`
    Writing is workshop work, so it went with the workshop.
- `plans/2026-12-18-barathea.md › The TUI is retired`
    Its writes went with it: batiste's notes on a draft, tarlatan's requests on landed plans, percale's `+`.
- `plans/2026-12-18-barathea.md › The draft and its notes stay phoropter's`
    Phoropter still reads the notes file and shows its hash, which is what the workshop's guard checks. Reading isn't writing, but the guard depends on it.
- `` plans/2026-10-31-batiste.md › The TUI writes only `plan.draft.notes.md` ``
    Against: the first named write was phoropter's own, in its TUI. It isn't anymore. History, kept because the reasoning (an annotator doesn't edit what it annotates) moved to phoropter-ui intact.
