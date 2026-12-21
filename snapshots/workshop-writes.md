---
at: 2594f23
---

# The workshop writes only its own material, reads git without changing it, and the browser keeps the record from acting

**View (Claude, from serge, the port's review and phoropter-ui's last take of writes and trust; taken at Jeff's ask, as one of the six views serge brought here; not yet read by Jeff):**
in the repository the workshop writes only into `drafts/`: the draft's notes, lenses, their
notes, and the focus link. It never writes the draft, a plan or git, never writes through a
link, and outside the repository writes only its settings file,
`~/.config/phoropter/settings.json`. It reads the repository two ways past the record's
pages: git, without changing it (a file at a commit, commits' dates, the tracked files), and
its own `drafts/lenses/`. The writes that answer what someone read are refused when that has
moved. On one origin, the browser holds the line the second port used to: every record page
says no script runs, no form posts and nothing is framed; the workshop's page can't be
framed; and every endpoint answers only a request carrying the token on the workshop's page,
new each time phoropter starts. A plan's raw HTML still renders on the record; it just can't
act. The workshop draws any page's prose through an allowlist, never as markup. It doesn't
fetch other sites: the browser reads a published one when its host allows it, and serving
never touches the network.

Read this when a change adds a write, an endpoint, a read past the record's pages, a new way
prose reaches the screen, or a new place the workshop runs. Anything that writes outside
`drafts/`, or answers a request without the token, moves this view, and the plan should say so.

How sure we are: the rule is phoropter-ui's since its first plan, and every write since kept
it. Here, Go tests check each policy, the token, `--no-workshop`, the refusals for paths that
climb out of where they belong, and that nothing writes through a link (25 in
`internal/workshop`). Ported as they were, and open: some note actions on a lens don't check
the lens's hash, and setting the focus deletes a `focus.md` that's a plain file. Who a note
says wrote it is still the settings' author, whoever sent it.

Evidence wanted: a plan that needs a write this view forbids, which is the moment to retake
it, not to make an exception. A browser where the policies don't hold.

What it's for: the facet a mistake would hurt most, written down here before it's ever
questioned. It may graduate into a guide checked on every build.

- `` plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token ``
    The guards, and why each.
- `internal/workshop/app.go`
    quote: `const CSPRecord = "script-src 'none'; form-action 'none'; frame-src 'none'"`
- `internal/workshop/workshop.go`
    quote: `func (w *Workshop) Allowed(r *http.Request) bool {`
    The token, checked on every endpoint.
- `internal/workshop/workshop.go`
    quote: `func writeInDrafts(path string, data []byte, perm os.FileMode) error {`
    No write through a link, from reviewing the port.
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
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/writes-and-trust.md`
    Its last take there: the plans each rule came from, and the Against notes, including who
    signs what Claude writes.
- `plans/2026-12-21-serge.as-built.md › The workshop never writes through a link, and saves only a lens's own file`
