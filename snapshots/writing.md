---
at: 7b0ae2a
---

# Phoropter writes only what someone ran it to write, and its workshop only into `drafts/`

**View (Claude, retaken in samite, when the workshop's writes joined this view; before that after barathea, and the workshop's view from serge and phoropter-ui's last take of writes and trust):**
nothing writes plans or git. Phoropter's commands write only what a person ran one to write:
`init`'s draft, `index`'s committed indexes, and a file named with `--out`. Everything else is the
workshop's, the other side of the same line, in the same binary: in the repository it writes only
into `drafts/` (the draft's notes, lenses and their notes, the focus link), never the draft, a plan
or git, never through a link, and outside the repository only its settings file,
`~/.config/phoropter/settings.json`. It reads git without changing it, and the writes that answer
what someone read are refused when that has moved. On one origin the browser holds the line: every
record page says no script runs, no form posts and nothing is framed; the workshop's page can't be
framed; and every endpoint answers only a request carrying the token on the workshop's page, new
each time phoropter starts. The workshop draws any page's prose, and since toile any diagram,
through an allowlist, never as markup. Serving never touches the network.

Read this when someone proposes that phoropter, or a page it serves, should write something; when a
change adds an endpoint, a read past the record's pages, or a new way prose reaches the screen; or
when someone asks "where do notes and lenses get written?" Anything that writes outside `drafts/`, or
answers a request without the token, moves this view, and the plan should say so.

How sure we are: the commands are few and each is a plan. The workshop's rule is phoropter-ui's since
its first plan, and every write since kept it; Go tests check each policy, the token,
`--no-workshop`, the refusals for paths that climb out of where they belong, and that nothing writes
through a link. Toile's diagrams are the newest way in, and a test tries to get scripts, links and
outside addresses past them. Still open from the port: some note actions on a lens don't check the
lens's hash, and setting the focus deletes a `focus.md` that's a plain file. Who a note says wrote it
is still the settings' author, whoever sent it.

Evidence wanted: a plan that needs a write this view forbids, which is the moment to retake it, not to
make an exception. A browser where the policies don't hold.

What it's for: a fixed answer to "may phoropter write this?", on the facet a mistake would hurt
most.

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
- `plans/2026-12-18-barathea.md › The draft and its notes stay phoropter's`
    Phoropter still reads the notes file and shows its hash, which is what the workshop's guard checks.
- `` plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token ``
    The guards, and why each.
- `plans/2026-12-21-serge.as-built.md › The workshop never writes through a link, and saves only a lens's own file`
- `plans/2026-12-28-samite.md › What the workshop writes joins what phoropter writes, as one view`
- `internal/workshop/app.go`
    quote: `const CSPRecord = "script-src 'none'; form-action 'none'; frame-src 'none'"`
- `internal/workshop/workshop.go`
    quote: `func (w *Workshop) Allowed(r *http.Request) bool {`
    The token, checked on every endpoint.
- `internal/workshop/workshop.go`
    quote: `func writeInDrafts(path string, data []byte, perm os.FileMode) error {`
    No write through a link.
- `internal/workshop/annotate.go`
    quote: ``var lensFileRE = regexp.MustCompile(`^drafts/lenses/[^/]+\.md$`)``
    A lens is a file directly in `drafts/lenses/`.
- `internal/workshop/reads.go`
    quote: `func SafeCommit(c string) bool { return safeCommitRE.MatchString(c) }`
    A commit is hex, never a flag or a range.
- `internal/workshop/front_test.go`
    The line, tested.
- `ui/src/app/SafeHtml.tsx`
    quote: `// A page's prose, as React elements. Never innerHTML: a public site's markup would run`
- `plans/2026-12-27-toile.md › What it draws reaches the page as our own elements, from a list of what's allowed`
- `ui/src/app/drawing_test.ts`
    quote: `Deno.test("nothing that runs, links, or loads from elsewhere gets through", () => {`
- `premises.md`
    quote: `**Phoropter reaches outside the repository only when someone runs it to.**`
- `` plans/2026-10-31-batiste.md › The TUI writes only `plan.draft.notes.md` ``
    Against: the first named write was phoropter's own, in its TUI. It isn't anymore. History, kept
    because the reasoning (an annotator doesn't edit what it annotates) moved to the workshop intact.
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/writes-and-trust.md`
    Its last take there: the plans each rule came from, and the Against notes, including who signs
    what Claude writes.
