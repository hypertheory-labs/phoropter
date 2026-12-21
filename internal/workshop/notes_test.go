package workshop

// phoropter-ui's server/notes_test.ts (the TUI's notes tests restated, dimity,
// and the app's own: editing and removing), in Go.

import (
	"reflect"
	"strings"
	"testing"
)

const draftText = "---\nbase: f02528f\n---\n\n# Let the panel remember which corner it was in\n\n" +
	"## Decision: The panel stores its corner in localStorage\n- where: `src/panel.ts`\n\n" +
	"**Because (Claude, not asked):** people move it out of the way and it comes back.\n\n" +
	"### Question: Should the corner be per app or `global`?\n**If unanswered:** per app, keyed by origin.\n\n" +
	"## Decline: A drag handle\n**Because (Claude, not asked):** four corners are enough.\n\n" +
	"### Select: Which corners count?\n- all four\n- only the bottom two\n\n**If unanswered:** all four.\n"

// The shape annotations.nvim writes.
const nvimNotes = "# Notes on plan.draft.md\n<!-- annotates: plan.draft.md sha256:000000000000 -->\n" +
	"<!-- Protocol: do not edit plan.draft.md while this file exists. -->\n\n## L10\n\n" +
	"> **Because (Claude, not asked):** people move it out of the way and it comes back.\n\n" +
	"Is localStorage everywhere?\n\n## L16-17\n\n> ## Decline: A drag handle\n\nFine by me.\n"

func eq[T any](t *testing.T, got, want T, what ...any) {
	t.Helper()
	if !reflect.DeepEqual(got, want) {
		t.Errorf("%v\n got: %#v\nwant: %#v", what, got, want)
	}
}

func headings(f *NotesFile) []string {
	var hs []string
	for _, n := range f.Notes {
		hs = append(hs, n.Heading)
	}
	return hs
}

func TestSourceHeadingsAsWritten(t *testing.T) {
	s := ParseSource(draftText)
	eq(t, []int{len(s.Prompts), len(s.Entries)}, []int{2, 2})
	// The page renders the backticks away; the source keeps them.
	p := FindPrompt(s, "question", "Should the corner be per app or global?")
	eq(t, p.Text, "Should the corner be per app or `global`?")
	eq(t, p.Line, 12)
	eq(t, s.Entries[1].Raw, "## Decline: A drag handle")
	eq(t, s.Entries[1].Line, 15)
	eq(t, FindPrompt(s, "Select", "Which corners count?").Options, []string{"all four", "only the bottom two"})
	eq(t, FindEntry(s, "Decision", "The panel stores its corner in localStorage").Line, 7)
}

func TestNotesRoundTrip(t *testing.T) {
	eq(t, FormatNotes(ParseNotes(nvimNotes)), nvimNotes)
}

func TestAnswersInDocumentOrderAndReplaced(t *testing.T) {
	src := ParseSource(draftText)
	f := ParseNotes(nvimNotes)
	q := FindPrompt(src, "Question", "Should the corner be per app or global?")
	lines, _ := AnswerLines(q, Answer{Kind: "Question", Text: "Per app."})
	f.Answer(src, q, lines)
	sel := FindPrompt(src, "Select", "Which corners count?")
	lines, _ = AnswerLines(sel, Answer{Kind: "Select", Chosen: []int{0}, Note: "top two hold the browser's UI."})
	f.Answer(src, sel, lines)
	f.Comment(src, nil, "jeff", "Small and good.")
	eq(t, strings.Join(headings(f), " | "),
		"— jeff | L10 | Question: Should the corner be per app or `global`? | L16-17 | Select: Which corners count?")
	if !strings.Contains(FormatNotes(f), "## Select: Which corners count?\n- [x] all four\n- [ ] only the bottom two\n\n**Note:** top two hold the browser's UI.\n") {
		t.Error(FormatNotes(f))
	}
	lines, _ = AnswerLines(q, Answer{Kind: "skip"})
	f.Answer(src, q, lines)
	eq(t, len(f.Notes), 5)
	out := FormatNotes(f)
	if !strings.Contains(out, "## Question: Should the corner be per app or `global`?\n**Skipped.**\n") || strings.Contains(out, "Per app.") {
		t.Error(out)
	}
	if _, err := AnswerLines(q, Answer{Kind: "Question", Text: "  "}); err == nil {
		t.Error("an empty answer was taken")
	}
}

func TestNoteOnEntryQuotesHeading(t *testing.T) {
	src := ParseSource(draftText)
	f := ParseNotes("")
	f.Comment(src, &src.Entries[1], "jeff", "Why not?")
	f.SetAnnotates("plan.draft.md", "plan.draft.md", draftText, true)
	sum := SHA256Hex(strings.TrimSuffix(draftText, "\n"))[:12]
	eq(t, FormatNotes(f),
		"# Notes on plan.draft.md\n<!-- annotates: plan.draft.md sha256:"+sum+" -->\n\n## L15 — jeff\n> ## Decline: A drag handle\n\nWhy not?\n")
}

func TestLandedPlanNotesNameThePlan(t *testing.T) {
	f := ParseNotes("")
	f.Comment(ParseSource(draftText), nil, "jeff", "This matters now.")
	f.SetAnnotates("2026-10-31-ramie.md", "plans/2026-10-31-ramie.md", "", false)
	eq(t, FormatNotes(f),
		"# Notes on 2026-10-31-ramie.md\n<!-- annotates: plans/2026-10-31-ramie.md -->\n\n## — jeff\n\nThis matters now.\n")
}

func TestNoteFoundEditedRemoved(t *testing.T) {
	f := ParseNotes(nvimNotes)
	i := f.FindNote("L16-17", "## Decline: A drag handle")
	eq(t, i, 1)
	eq(t, CommentOf(f.Notes[i]), "Fine by me.")
	f.EditNote(i, "Answered further down, never mind.")
	if !strings.Contains(FormatNotes(f), "## L16-17\n> ## Decline: A drag handle\n\nAnswered further down, never mind.\n") {
		t.Error(FormatNotes(f))
	}
	j := f.FindNote("L10", "**Because (Claude, not asked):** people move it out of the way and it comes back.")
	f.Notes = append(f.Notes[:j], f.Notes[j+1:]...)
	eq(t, headings(f), []string{"L16-17"})
	eq(t, f.FindNote("L99", ""), -1)
}

func TestEntriesAlikeMatchNeither(t *testing.T) {
	src := ParseSource("## Decision: Use `a`\n\n## Decision: Use a\n")
	if FindEntry(src, "Decision", "Use a") != nil {
		t.Error("matched one of two")
	}
}
