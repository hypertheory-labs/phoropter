package site

import (
	"testing"
)

// percale: a lens is references in the syntax where: uses, each with an
// optional note; every line shows, resolved or saying why not.
func TestParseLens(t *testing.T) {
	l := ParseLens("---\nrepository: abc1234\n---\n\n# Auth\n\nSign-in, for the module.\n\n- `plans/a.md › One`\n- `plans/b.md` — the whole plan\n- ``plans/c.md › Has `ticks` `` : with a note\n")
	if l.Title != "Auth" || l.Repository != "abc1234" || l.Intro != "Sign-in, for the module." || len(l.Items) != 3 {
		t.Fatalf("%+v", l)
	}
	if l.Items[1].Ref != "plans/b.md" || l.Items[1].Note != "the whole plan" || l.Items[2].Ref != "plans/c.md › Has `ticks`" || l.Items[2].Note != "with a note" {
		t.Errorf("%+v", l.Items)
	}
}

// lawn: a lens written as prompt prep reads back whole. Indented lines under
// an item are its note, a paragraph between items closes the one above, and
// prose after the list is the lens's own.
func TestLensNotesReadBackWhole(t *testing.T) {
	l := ParseLens(`# Dev server

How the dev server behaves.

- ` + "`plans/a.md › One`" + ` — fine for now
  - 5.9s on the first request
  - does hot reload change this?

    a second paragraph, still about One
- ` + "`plans/b.md`" + `

Between items, and so the lens's.

- ` + "`plans/c.md › Three`" + `

Want to talk it through?
`)
	if len(l.Items) != 3 {
		t.Fatalf("%d items: %+v", len(l.Items), l.Items)
	}
	if want := "fine for now\n\n- 5.9s on the first request\n- does hot reload change this?\n\n  a second paragraph, still about One"; l.Items[0].Note != want {
		t.Errorf("note:\n%q\nwant\n%q", l.Items[0].Note, want)
	}
	if l.Items[1].Note != "" || l.Intro != "How the dev server behaves." {
		t.Errorf("%+v %q", l.Items[1], l.Intro)
	}
	if l.Closing != "Between items, and so the lens's.\n\nWant to talk it through?" {
		t.Errorf("closing %q", l.Closing)
	}
}
