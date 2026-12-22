package site

import (
	"regexp"
	"testing"
)

// baize: among what's already here at a draft's anchor, an open guess carries
// a second name, openGuessHere, and an answered guess doesn't.
func TestAlreadyHereMarksOpenGuesses(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n"+
		"## Decision: Keep it small\n- where: `code.go`\n\n**Because (t):** yes.\n\n"+
		"## Guess: Nobody needs more\n- where: `code.go`\n\n**Disproved if:** someone does.\n\n"+
		"## Guess: It stays fast\n- where: `code.go`\n\n**Disproved if:** it slows.\n")
	write("plans/2026-01-01-one.as-built.md", "---\nhead: HEAD\n---\n\n# As built: one\n\n"+
		"## Answered: It stays fast\n**Answer (t):** held. Measured.\n")
	commit("2026-01-01T00:00:00Z", "one")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	write(DraftFile, "---\nbase: HEAD\n---\n\n# A draft\n\n## Decision: Something here\n- where: `code.go`\n\n**Because (t):** a test.\n")
	d, err := ReadDraft(s, root)
	if err != nil {
		t.Fatal(err)
	}
	page := DraftPage(s, d).HTML
	got := regexp.MustCompile(`itemprop="(alreadyHere(?: openGuessHere)?)" href="[^"]*">([^<]+)</a>`).FindAllStringSubmatch(page, -1)
	want := [][2]string{
		{"alreadyHere openGuessHere", "Guess: Nobody needs more"},
		{"alreadyHere", "Decision: Keep it small"},
		{"alreadyHere", "Guess: It stays fast"},
	}
	if len(got) != len(want) {
		t.Fatalf("links: %v", got)
	}
	for i, w := range want {
		if got[i][1] != w[0] || got[i][2] != w[1] {
			t.Errorf("link %d = %q %q, want %q %q", i, got[i][1], got[i][2], w[0], w[1])
		}
	}
}
