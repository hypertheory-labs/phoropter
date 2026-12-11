package site

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// kersey: two plans with one name each get a page; the first keeps the name's
// address, each links to the other, and check says the name is taken.
func TestTwoPlansWithOneName(t *testing.T) {
	root := t.TempDir()
	when := "2026-01-01T00:00:00Z"
	git := func(args ...string) {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	plan := func(title string) string { return "---\nbase: none\n---\n\n# " + title + "\n" }
	git("init", "-q")
	// The later date is committed first: order is by the commit that added a
	// plan, so it keeps the name.
	write("plans/2026-02-01-alpha.md", plan("Second by date"))
	write("plans/2026-02-01-alpha.as-built.md", "---\nhead: none\n---\n\n# As built\n")
	git("add", ".")
	git("commit", "-q", "-m", "one")
	when = "2026-03-01T00:00:00Z"
	write("plans/2026-01-01-alpha.md", plan("First by date"))
	write("plans/2026-03-01-beta.md", plan("Beta"))
	git("add", ".")
	git("commit", "-q", "-m", "two")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	href := map[string]string{}
	shares := map[string]int{}
	for _, p := range s.Plans {
		href[p.File] = p.Href
		shares[p.File] = len(p.SharesName)
		if p.AsBuilt != nil && p.AsBuilt.Href != p.Href+"as-built/" {
			t.Errorf("as-built href %s under %s", p.AsBuilt.Href, p.Href)
		}
	}
	want := map[string]string{
		"plans/2026-02-01-alpha.md": "plans/alpha/",
		"plans/2026-01-01-alpha.md": "plans/2026-01-01-alpha/",
		"plans/2026-03-01-beta.md":  "plans/beta/",
	}
	for f, h := range want {
		if href[f] != h {
			t.Errorf("%s: href %q, want %q", f, href[f], h)
		}
	}
	if shares["plans/2026-02-01-alpha.md"] != 1 || shares["plans/2026-01-01-alpha.md"] != 1 || shares["plans/2026-03-01-beta.md"] != 0 {
		t.Errorf("shares: %v", shares)
	}

	if got := nameTaken(s, "plans/2026-01-01-alpha.md"); !strings.Contains(got, "Its page is plans/2026-01-01-alpha/, since the first") {
		t.Errorf("later: %s", got)
	}
	if got := nameTaken(s, "plans/2026-02-01-alpha.md"); !strings.Contains(got, "since it came first") {
		t.Errorf("first: %s", got)
	}
	if got := nameTaken(s, "plans/2026-04-01-beta.md"); !strings.Contains(got, "choose another before committing") {
		t.Errorf("uncommitted: %s", got)
	}
	if got := nameTaken(s, "plans/2026-04-01-gamma.md"); got != "" {
		t.Errorf("a new name: %s", got)
	}
}
