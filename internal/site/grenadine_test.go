package site

import (
	"fmt"
	"strings"
	"testing"
)

// grenadine (#19, #17): an earlier take has its title; an Against is marked;
// the home's count and the view's since agree, as-builts included; check
// says how far behind a view is; the header's views link has a rel.
func TestGrenadinesSmallThings(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n\nfunc A() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	write("snapshots/a.md", "---\nat: "+first[:7]+"\n---\n\n# A is old\n\n**View (t):** A stays.\n\n- `code.go`\n    quote: `func A() {}`\n")
	commit("2026-01-02T00:00:00Z", "take")
	write("snapshots/a.md", "---\nat: "+first[:7]+"\n---\n\n# A is new\n\n**View (t):** A stays still.\n\n- `code.go`\n    quote: `func A() {}`\n    The function.\n    Against: nobody calls it,\n    yet.\n")
	commit("2026-01-03T00:00:00Z", "retake")
	write("plans/2026-01-01-one.as-built.md", "---\nhead: "+first[:7]+"\n---\n\n# As built\n\n## Chose: A stays where it is\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	write("plans/2026-01-04-two.md", "---\nbase: none\n---\n\n# Two\n\n## Decision: Still A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	commit("2026-01-04T00:00:00Z", "since")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	sn := s.Snapshots[0]
	if len(sn.Since) != 2 {
		t.Fatalf("a plan's entry and an as-built's should both be since: %d", len(sn.Since))
	}
	page := SnapshotPage(s, sn).HTML
	if want := fmt.Sprintf(`itemprop="sinceCount" value="%d"`, strings.Count(page, `itemprop="since"`)); !strings.Contains(SnapshotsPage(s).HTML, want) {
		t.Errorf("the views list should count what the view's page lists (sharkskin moved it off the home): want %s", want)
	}
	if !strings.Contains(page, `<span itemprop="title">A is old</span>`) {
		t.Errorf("an earlier take carries its title")
	}
	if !strings.Contains(page, `<meta itemprop="against" content="Against: nobody calls it, yet.">`) {
		t.Errorf("an Against is marked, from its line to the note's end")
	}
	if !strings.Contains(page, `<a rel="views" class="views-link"`) {
		t.Errorf("the header's views link has a rel")
	}
	if got := behind(sn); !strings.Contains(got, "taken at `"+first[:7]+"`, 2 entries since") {
		t.Errorf("behind: %q", got)
	}
	if against("The function.\nNothing against it.") != "" {
		t.Errorf("only a line that starts Against counts")
	}
}
