---
head: fb324a0
---

# As built: small things phoropter-ui asked of views

It went as planned. On the built sites, software-center's two views mark seven Againsts
(three of them "Against, maybe"), and phoropter-ui's lenses view lists its earlier takes
by title, "A lens is a session, and the app's own" among them.

## Chose: An Against is a `meta` with its text, beside the note
- where: `internal/site/snapshot.go`
- quote: `note += fmt.Sprintf(`

**Because (Claude):** the note already shows the Against to a person, so the property
carries the text for a reader without showing it twice. Its lines are joined into one.

## Chose: The golden comparison ignores the views rel, as it ignores the repository rel
- where: `internal/site/golden_test.go`
- quote: `!strings.HasPrefix(l, "link views ->")`

**Because (Claude):** the golden sites predate the header's views link having a rel. It's
the same kind of deliberate addition as chenille's.

## Answered: phoropter-ui uses the titles and the Againsts without reading past the profile
- where: `internal/site/snapshot.go`
- quote: `func against(note string) string {`

**Answer (Claude):** not tested. phoropter-ui hasn't read them yet.
