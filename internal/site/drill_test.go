package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// drill: a walkthrough draws each excerpt's code at the generated commit and
// says, excerpt by excerpt, whether it's as it was at its at:; the view it
// serves lists it; check fails one that serves no view.
func TestAWalkthroughDrawsItsCodeAndSaysHowItDrifted(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	// Far enough apart that a change near one isn't in another's drawn lines.
	filler := "// one\n// two\n// three\n// four\n// five\n// six\n// seven\n// eight\n"
	write("auth.go", "package x\n\nfunc SignIn() {}\n"+filler+"\nfunc Roles() {}\n"+filler+"\nfunc Gone() {}\n")
	write("snapshots/auth.md", "---\nat: HEAD\n---\n\n# Auth\n\n**View (t):** auth is in one place.\n\n- `auth.go`\n")
	first := commit("2026-01-01T00:00:00Z", "code and view")
	write("snapshots/walkthroughs/auth.md", "---\nserves: snapshots/auth.md\nat: "+first[:7]+"\n---\n\n# How auth works here\n\n"+
		"The four parts, before any code.\n\n```mermaid\nflowchart LR\n- `not an excerpt`\n```\n\n"+
		"Signing in starts here:\n\n- `auth.go`\n    quote: `func SignIn() {}`\n    It's where it starts.\n\n"+
		"Roles come next:\n\n- `auth.go`\n    quote: `func Roles() {}`\n\n"+
		"And this one goes:\n\n- `auth.go`\n    quote: `func Gone() {}`\n\nThe end.\n")
	commit("2026-01-02T00:00:00Z", "walkthrough")
	// Roles' quote still matches, but the line after it changed; Gone is gone.
	write("auth.go", "package x\n\nfunc SignIn() {}\n"+filler+"\nfunc Roles() {}\n// a new line beside it\n"+filler)
	commit("2026-01-03T00:00:00Z", "code moves on")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Walkthroughs) != 1 {
		t.Fatalf("want one walkthrough, got %d", len(s.Walkthroughs))
	}
	w := s.Walkthroughs[0]
	if got := len(w.Excerpts()); got != 3 {
		t.Fatalf("want 3 excerpts (the bullet inside the fence isn't one), got %d", got)
	}
	drift := []string{}
	for _, e := range w.Excerpts() {
		drift = append(drift, e.Drift)
	}
	if strings.Join(drift, ",") != "as taken,changed,gone" {
		t.Errorf("drift = %v, want as taken, changed, gone", drift)
	}
	page := WalkthroughPage(s, w).HTML
	for _, want := range []string{
		`<a rel="serves" itemprop="serves" href="../../../snapshots/auth/">Auth</a>`,
		`<span itemprop="excerptCount">3</span> excerpts: <span itemprop="asTaken">1</span> as taken, <span itemprop="changed">1</span> changed since, <span itemprop="gone">1</span> gone`,
		`<data itemprop="drift" value="as taken">`,
		`<data itemprop="drift" value="changed">`,
		`<mark class="line">func SignIn() {}</mark>`,
		`itemprop="prose"`,
		`language-mermaid`,
		`It's where it starts.`,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("the walkthrough's page lacks %s", want)
		}
	}
	if strings.Count(page, `role" itemprop="role">at<`) > 0 {
		t.Error("the page draws the at: view too; it should draw only the code as it is now")
	}
	view := SnapshotPage(s, s.Snapshots[0]).HTML
	if !strings.Contains(view, `itemprop="walkthrough" href="../../snapshots/walkthroughs/auth/">How auth works here</a> <span class="meta">1 of 3 excerpts as taken</span>`) {
		t.Errorf("the view doesn't list its walkthrough:\n%s", view)
	}

	// check: one serving nothing fails, and says why.
	os.WriteFile(filepath.Join(root, "snapshots", "walkthroughs", "loose.md"), []byte("# Loose\n\nSomething.\n\n- `auth.go`\n    quote: `func SignIn() {}`\n"), 0o644)
	c, err := CheckDoc(s, root, "snapshots/walkthroughs/loose.md")
	if err != nil {
		t.Fatal(err)
	}
	if c.Failed() != 1 || !strings.Contains(c.Report(), "It serves no view") {
		t.Errorf("want one failure, for serving no view:\n%s", c.Report())
	}
	c, _ = CheckDoc(s, root, "snapshots/walkthroughs/auth.md")
	if c.Failed() != 1 {
		t.Errorf("want one failure, the gone quote:\n%s", c.Report())
	}
}
