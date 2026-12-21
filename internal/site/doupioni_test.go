package site

import (
	"io"
	"net/http"
	"path/filepath"
	"strings"
	"testing"
)

// doupioni: the served draft page, with its prompts and the notes beside it,
// on a repository and a draft written here. It was covered by a golden page
// of mock-control, which the tests no longer need.
func TestServedDraftHasPromptsAndNotes(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("panel.ts", "export const panel = {\n  selector: 'mock-panel',\n};\n")
	base := commit("2026-01-01T00:00:00Z", "panel")
	write("drafts/plan.draft.md", "---\nbase: "+base[:7]+"\n---\n\n# Let the panel remember its corner\n\nA test draft.\n\n"+
		"## Decision: The panel stores its corner\n- where: `panel.ts`\n- quote: `selector: 'mock-panel',`\n\n**Because (Claude, not asked):** people move it out of the way.\n\n"+
		"### Question: Should the corner be per app or global?\n**If unanswered:** per app.\n\n"+
		"## Decline: A drag handle\n**Because (Claude, not asked):** four corners are enough.\n\n"+
		"### Select: Which corners count?\n- all four\n- only the bottom two\n\n**If unanswered:** all four.\n")
	write("drafts/plan.draft.notes.md", "# Notes on plan.draft.md\n\n"+
		"## Question: Should the corner be per app or global?\n\nPer app.\n\n"+
		"## L14 (Jeff)\n\n> **Because (Claude, not asked):** people move it out of the way.\n\nIs localStorage everywhere?\n\n"+
		"## General (Jeff)\n\nSmall and good.\n\n"+
		"## Select: Which corners count?\n- [x] all four\n- [ ] only the bottom two\n")
	repo := &Repo{Dir: root}
	served, err := Serve(ServeOptions{Repo: repo, Ref: "HEAD", Out: filepath.Join(t.TempDir(), "site"), Port: 4330, Store: NewStore(repo, t.TempDir(), nil), Guide: testGuide})
	if err != nil {
		t.Fatal(err)
	}
	defer served.Server.Close()
	res, err := http.Get(served.URL + "draft/")
	if err != nil {
		t.Fatal(err)
	}
	b, _ := io.ReadAll(res.Body)
	res.Body.Close()
	page := string(b)
	structure, prose := dump(t, page, "draft/index.html")
	have := map[string]bool{}
	for _, l := range append(structure, prose...) {
		have[l] = true
	}
	for _, want := range []string{
		"item0.served[0] = local",
		"item0.file[0] = drafts/plan.draft.md",
		"item1.entry[0].anchor[0].view[0].status[0] = found",
		"item1.entry[1].kind[0] = Decline",
		"item1.prompt[0].kind[0] = Question",
		"item1.prompt[0].fallback[0] = per app.",
		"item1.prompt[0].answer[0] = Per app.",
		"item1.prompt[1].kind[0] = Select",
		"item1.prompt[1].option[0] = all four",
		"item1.prompt[1].option[1] = only the bottom two",
		"item1.prompt[1].fallback[0] = all four.",
		"item1.annotation[0].heading[0] = General (Jeff)",
		"item1.annotation[0].comment[0] = Small and good.",
		"item1.annotation[1].heading[0] = L14 (Jeff)",
		"item1.annotation[1].quote[0] = **Because (Claude, not asked):** people move it out of the way.",
		"item1.annotation[1].comment[0] = Is localStorage everywhere?",
	} {
		if !have[want] {
			t.Errorf("the draft page lacks %s", want)
		}
	}
	// A Select's answer keeps which boxes were ticked.
	if !strings.Contains(page, `<li><input checked="" disabled="" type="checkbox"> all four</li>`) {
		t.Error("the Select's answer lost its ticked box")
	}
	// The line note sits after the entry it quotes, before the next entry.
	if note, next := strings.Index(page, "Is localStorage everywhere?"), strings.Index(page, `id="a-drag-handle"`); note < 0 || note > next {
		t.Error("the line note isn't placed after the entry it quotes")
	}
}
