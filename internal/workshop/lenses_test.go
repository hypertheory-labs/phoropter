package workshop

// phoropter-ui's server/lenses_test.ts, in Go.

import (
	"strings"
	"testing"
)

func TestInsertItemAfterLastItem(t *testing.T) {
	cases := [][2]string{
		{"# L\n\n", "# L\n\n- new\n"},
		{"# L\n\nIntro.", "# L\n\nIntro.\n\n- new\n"},
		{"# L\n\n- a\n  note\n\n  more\n\nClosing.\n", "# L\n\n- a\n  note\n\n  more\n- new\n\nClosing.\n"},
		{"# L\n\n- a\n- b\n", "# L\n\n- a\n- b\n- new\n"},
	}
	for _, c := range cases {
		eq(t, InsertItem(c[0], "- new"), c[1], c[0])
	}
}

func TestLensSlug(t *testing.T) {
	eq(t, LensSlug("  What if we dropped TanStack Router?  "), "what-if-we-dropped-tanstack-router")
	eq(t, LensSlug("../../etc"), "etc")
	eq(t, LensSlug("!!!"), "")
}

func TestReferenceNamesTitleAsWritten(t *testing.T) {
	plan := "# P\n\n## Decision: Pages pass through `untouched`\n\n## Guess: Plain one\n"
	ref, err := Reference("plans/2026-12-13-p.md", plan, &EntryRef{Kind: "Decision", Title: "Pages pass through untouched"})
	eq(t, ref, "plans/2026-12-13-p.md › Pages pass through `untouched`")
	eq(t, err, error(nil))
	ref, _ = Reference("plans/2026-12-13-p.md", plan, nil)
	eq(t, ref, "plans/2026-12-13-p.md")
	if _, err := Reference("plans/x.md", plan, &EntryRef{Kind: "Decline", Title: "Plain one"}); err == nil {
		t.Error("found an entry of the wrong kind")
	}
}

func TestReferenceWithBacktickNotAddedTwice(t *testing.T) {
	ref := "plans/x.md › Into `drafts/`"
	eq(t, Span(ref), "`` plans/x.md › Into `drafts/` ``")
	once, added := AppendTo(NewLens("Auth", "d2484b674e3f"), ref)
	eq(t, added, true)
	eq(t, once, "---\nrepository: d2484b6\n---\n\n# Auth\n\n- `` plans/x.md › Into `drafts/` ``\n")
	_, added = AppendTo(once, ref)
	eq(t, added, false)
}

// shalloon: one item at a time.
const handed = "# What switching would affect\n\nWhy these.\n\n" +
	"- `plans/a.md › One`\n  the agent's note\n- `` plans/b.md › Two `x` ``\n- `plans/a.md › One`\n\nClosing words.\n"

func TestItemLines(t *testing.T) {
	lines := func(ref string, nth int) []int {
		s, e, ok := ItemLines(handed, ref, nth)
		if !ok {
			return nil
		}
		return []int{s, e}
	}
	eq(t, lines("plans/a.md › One", 0), []int{4, 6})
	eq(t, lines("plans/b.md › Two `x`", 0), []int{6, 7})
	eq(t, lines("plans/a.md › One", 1), []int{7, 8})
	eq(t, lines("plans/a.md › One", 2), []int(nil))
}

func TestItemReferenceSpans(t *testing.T) {
	// What the TS regex /^(`+) ?(.*?) ?\1(?!`)/ gives, backing off included.
	cases := map[string]string{
		"- `a`":            "a",
		"- `` a `b` ``":    "a `b`",
		"- ``a```":         "a`",
		"- `a` (new)":      "a",
		"- plain text":     "plain text",
		"- `unclosed":      "`unclosed",
		"- ``a`":           "",
		"- `a`b` c":        "a",
		"-  `a`":           "`a`",
		"- ` spaced ` x":   "spaced",
		"- `p.md › T` and": "p.md › T",
		"- `a ` b`":        "a",
		"- `` `":           "",
		"- `a  `x":         "a",
	}
	for line, want := range cases {
		got, ok := ItemReference(line)
		eq(t, ok, true, line)
		eq(t, got, want, line)
	}
	if _, ok := ItemReference("not an item"); ok {
		t.Error("a line that isn't an item has a reference")
	}
}

// tattersall: paragraphs, by counting.
const prose = "---\nrepository: 52f3fb6\n---\n\n# A lens\n\nWhy these.\n\nNoticed: `code` and *more*.\n\n" +
	"- `plans/a.md › One`\n  a note\n\n  more note\n- `plans/b.md`\n\nTurned: one.\n\nTried: two\non two lines.\n"

func TestProseBlocks(t *testing.T) {
	eq(t, ProseBlocks(prose), []ProseBlock{
		{"intro", 6, 7},
		{"intro", 8, 9},
		{"closing", 16, 17},
		{"closing", 18, 20},
	})
	var sections []string
	for _, b := range ProseBlocks("# Notes only\n\nOne.\n\nTwo.\n") {
		sections = append(sections, b.Section)
	}
	eq(t, sections, []string{"intro", "intro"})
}

// cheesecloth: notes on a lens, by place.
func TestLensPlacesInOrder(t *testing.T) {
	var got []string
	for _, p := range LensPlaces(prose) {
		if p.Place.Kind == "item" {
			got = append(got, "item "+itoaT(p.Place.Nth))
		} else {
			got = append(got, p.Place.Section+" "+itoaT(p.Place.Index))
		}
	}
	eq(t, got, []string{"intro 0", "intro 1", "item 0", "item 0", "closing 0", "closing 1"})
}

func itoaT(n int) string { return string(rune('0' + n)) }

func TestNoteQuotesAndIsPlacedBack(t *testing.T) {
	item, ok := QuoteFor(prose, Place{Kind: "item", Reference: "plans/a.md › One"})
	eq(t, ok, true)
	eq(t, item, Quoted{Line: 11, EndLine: 11, Quote: []string{"- `plans/a.md › One`"}})
	tried, turned := "Tried: two", "Turned"
	para, ok := QuoteFor(prose, Place{Kind: "paragraph", Section: "closing", Index: 1, Starts: &tried})
	eq(t, ok, true)
	eq(t, para, Quoted{Line: 19, EndLine: 20, Quote: []string{"Tried: two", "on two lines."}})
	_, ok = QuoteFor(prose, Place{Kind: "paragraph", Section: "closing", Index: 1, Starts: &turned})
	eq(t, ok, false)

	f := ParseNotes("")
	f.Quoted(ParseSource(prose), para, "Jeff", "drop this")
	f.Quoted(ParseSource(prose), item, "Jeff", "why this one?")
	text := FormatNotes(f)
	if !strings.Contains(text, "## L11 — Jeff\n> - `plans/a.md › One`\n\nwhy this one?") {
		t.Error(text)
	}
	if strings.Index(text, "L11") > strings.Index(text, "L19-20") {
		t.Error("not in the lens's order:", text)
	}
	eq(t, PlaceOf(prose, "Tried: two\non two lines.", 19), &Place{Kind: "paragraph", Section: "closing", Index: 1})
	eq(t, PlaceOf(prose, "- `plans/a.md › One`", 11), &Place{Kind: "item", Reference: "plans/a.md › One"})
	eq(t, PlaceOf(prose, "gone", 3), (*Place)(nil))
}

func TestParseLens(t *testing.T) {
	text := strings.Join([]string{
		"---",
		"repository: 52f3fb6",
		"---",
		"",
		"# Where `code` fits",
		"",
		"Heading somewhere.",
		"Two lines.",
		"",
		"Second paragraph.",
		"",
		"- `plans/2026-12-13-chiffon.md › A title`",
		"  a note,",
		"    indented more",
		"- `snapshots/lenses.md` (new)",
		"- `plans/2026-12-13-chiffon.md › A title`",
		"",
		"Closing words.",
		"",
	}, "\n")
	lens := ParseLens(text)
	eq(t, lens.Title, "Where `code` fits")
	eq(t, lens.Repository, "52f3fb6")
	eq(t, lens.Intro, []string{"Heading somewhere.\nTwo lines.", "Second paragraph."})
	eq(t, lens.Closing, []string{"Closing words."})
	var items [][3]any
	for _, i := range lens.Items {
		items = append(items, [3]any{i.Reference, i.Nth, i.Line})
	}
	eq(t, items, [][3]any{
		{"plans/2026-12-13-chiffon.md › A title", 0, 12},
		{"snapshots/lenses.md", 0, 15},
		{"plans/2026-12-13-chiffon.md › A title", 1, 16},
	})
	eq(t, lens.Items[0].Note, "a note,\n  indented more")
	eq(t, lens.Items[1].Note, "")
	eq(t, []bool{lens.Items[0].IsNew, lens.Items[1].IsNew}, []bool{false, true})
}
