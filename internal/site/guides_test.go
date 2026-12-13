package site

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// ottoman: a guide in guides/ gets a page with what it rests on, what's
// touched it since it last changed, and its history with each Plan: trailer;
// guides/ lists "Using phoropter" first.
func TestAGuideSaysWhatItRestsOnAndItsHistory(t *testing.T) {
	dir := t.TempDir()
	git := func(args ...string) string {
		out, err := exec.Command("git", append([]string{"-C", dir, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...).CombinedOutput()
		if err != nil {
			t.Fatal(string(out))
		}
		return strings.TrimSpace(string(out))
	}
	write := func(name, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(dir, name)), 0o755)
		os.WriteFile(filepath.Join(dir, name), []byte(text), 0o644)
	}
	git("init", "-q")
	write("a.txt", "one\n")
	git("add", ".")
	git("commit", "-q", "-m", "code")
	base := git("rev-parse", "--short", "HEAD")
	write("plans/2026-01-01-alpha.md", "---\nbase: "+base+"\n---\n\n# Alpha\n\n## Decision: Reviews happen on the draft\n- where (new): `guides/reviews.md`\n\n**Because (t):** it held.\n")
	git("add", ".")
	git("commit", "-q", "-m", "plan")
	write("guides/reviews.md", "# Reviews\n\nReview the draft, not the diff. Then build.\n\n## Why\n\nBecause.\n")
	git("add", ".")
	git("commit", "-q", "-m", "alpha: the reviews guide\n\nPlan: plans/2026-01-01-alpha.md")
	write("guides/reviews.md", "# Reviews\n\nReview the draft, not the diff. Then build, joyfully.\n\n## Why\n\nBecause.\n")
	git("commit", "-q", "-am", "a joke")
	write("plans/2026-01-02-beta.md", "---\nbase: "+base+"\n---\n\n# Beta\n\n## Guess: Nobody reads the diff\n- where: `guides/reviews.md`\n- quote: `not the diff`\n")
	git("add", ".")
	git("commit", "-q", "-m", "beta")

	repo := &Repo{Dir: dir}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Guides) != 1 {
		t.Fatalf("guides: %+v", s.Guides)
	}
	g := s.Guides[0]
	if g.Title != "Reviews" || g.Opening != "Review the draft, not the diff. Then build, joyfully." || g.Href != "guides/reviews/" {
		t.Errorf("guide: %q %q %q", g.Title, g.Opening, g.Href)
	}
	if len(g.RestsOn) != 2 || g.RestsOn[0].Plan.Name != "alpha" {
		t.Errorf("rests on: %+v", g.RestsOn)
	}
	if len(g.Since) != 1 || g.Since[0].Plan.Name != "beta" {
		t.Errorf("since: %+v", g.Since)
	}
	if len(g.History) != 2 || g.History[0].Plan != "" || g.History[1].Plan != "plans/2026-01-01-alpha.md" {
		t.Errorf("history: %+v", g.History)
	}
	page := GuidePage(s, g).HTML
	for _, want := range []string{`itemprop="restsOn"`, `<span class="note">no plan</span>`, `<a itemprop="plan" href="../../plans/alpha/">alpha</a>`, `“<span itemprop="subject">a joke</span>”`} {
		if !strings.Contains(page, want) {
			t.Errorf("guide page lacks %s", want)
		}
	}
	list := GuidesPage(s).HTML
	if i, j := strings.Index(list, "Using phoropter"), strings.Index(list, ">Reviews<"); i < 0 || j < 0 || i > j {
		t.Errorf("guides/ should list Using phoropter, then Reviews:\n%s", list)
	}
}

// tussore: a guide moved from notes/ keeps the entries whose quotes were
// traced to its new path.
func TestAMovedGuideKeepsWhatItRestsOn(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	write("notes/guides/a.md", "# A\n\nKeep this line.\n")
	base := commit("2026-01-01T00:00:00Z", "guide")
	write("plans/2026-01-02-p.md", "---\nbase: "+base[:7]+"\n---\n\n# P\n\n## Decision: Keep it\n- where: `notes/guides/a.md`\n- quote: `Keep this line.`\n\n**Because (t):** yes.\n")
	commit("2026-01-02T00:00:00Z", "plan")
	git("mv", "notes/guides", "guides")
	commit("2026-01-03T00:00:00Z", "move")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Guides) != 1 || len(s.Guides[0].RestsOn) != 1 || s.Guides[0].RestsOn[0].Plan.Name != "p" {
		t.Fatalf("the moved guide should rest on p: %+v", s.Guides)
	}
}

// mull: an entry whose quote had drifted before the move still rests on the
// moved guide.
func TestAMovedGuideKeepsADriftedEntry(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	write("notes/guides/a.md", "# A\n\nKeep this line.\n"+strings.Repeat("Other text that stays the same.\n", 20))
	base := commit("2026-01-01T00:00:00Z", "guide")
	write("plans/2026-01-02-p.md", "---\nbase: "+base[:7]+"\n---\n\n# P\n\n## Decision: Keep it\n- where: `notes/guides/a.md`\n- quote: `Keep this line.`\n\n**Because (t):** yes.\n")
	commit("2026-01-02T00:00:00Z", "plan")
	write("notes/guides/a.md", "# A\n\nKeep this one instead.\n"+strings.Repeat("Other text that stays the same.\n", 20))
	commit("2026-01-03T00:00:00Z", "drift")
	git("mv", "notes/guides", "guides")
	commit("2026-01-04T00:00:00Z", "move")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Guides) != 1 || len(s.Guides[0].RestsOn) != 1 {
		t.Fatalf("the moved guide should still rest on p, though its quote drifted: %+v", s.Guides[0].RestsOn)
	}
}
