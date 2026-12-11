package site

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestParseSnapshot(t *testing.T) {
	sn := ParseSnapshot("---\nat: abc1234\n---\n\n# Topic\n\n**View (Jeff and Claude):** we do it\nthis way.\n\nMore intro.\n\n- `plans/x.md › Decision: One` — first\n- `code.go`\n    quote: `` func `A`() ``\n    why it matters\n\nClosing.\n")
	if sn.At != "abc1234" || sn.Title != "Topic" || sn.ViewSource != "Jeff and Claude" || sn.View != "we do it\nthis way." || sn.Intro != "More intro." || sn.Closing != "Closing." {
		t.Fatalf("parsed %+v", sn)
	}
	if len(sn.Items) != 2 || sn.Items[0].Note != "first" || sn.Items[0].HasQuote {
		t.Fatalf("first item %+v", sn.Items[0])
	}
	if it := sn.Items[1]; !it.HasQuote || it.Quote != "func `A`()" || it.Note != "why it matters" {
		t.Fatalf("second item %+v", it)
	}
}

// tabby: a snapshot's code is explained once a plan anchors at it, what's
// landed since `at:` is listed, and each earlier version of the file is an
// earlier view.
func TestSnapshotFacts(t *testing.T) {
	root := t.TempDir()
	when := "2026-01-01T00:00:00Z"
	git := func(args ...string) string {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
		return strings.TrimSpace(string(out))
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	commit := func(at, msg string) string {
		when = at
		git("add", ".")
		git("commit", "-q", "-m", msg)
		return git("rev-parse", "HEAD")
	}
	git("init", "-q")
	write("code.go", "package x\n\nfunc A() {}\n\nfunc B() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	snapshot := func(view string) string {
		return "---\nat: " + first[:7] + "\n---\n\n# Topic\n\n**View (t):** " + view + "\n\n- `plans/2026-01-01-one.md › Decision: Keep A`\n- `code.go`\n    quote: `func A() {}`\n- `code.go`\n    quote: `func B() {}`\n    no plan yet\n"
	}
	write("snapshots/topic.md", snapshot("first view. More."))
	commit("2026-01-02T00:00:00Z", "take")
	write("plans/2026-02-01-two.md", "---\nbase: none\n---\n\n# Two\n\n## Decision: Keep B\n- where: `code.go`\n- quote: `func B() {}`\n\n**Because (t):** yes.\n\n## Decision: Unrelated\n- where: `other.go`\n\n**Because (t):** no.\n")
	write("other.go", "package x\n")
	commit("2026-02-01T00:00:00Z", "two")
	write("snapshots/topic.md", snapshot("second view."))
	retaken := commit("2026-02-02T00:00:00Z", "retake")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Snapshots) != 1 {
		t.Fatalf("%d snapshots", len(s.Snapshots))
	}
	sn := s.Snapshots[0]
	if sn.AtCommit == nil || sn.AtCommit.SHA != first {
		t.Errorf("at: %+v", sn.AtCommit)
	}
	if sn.Taken[0] != retaken || sn.Taken[1] != "2026-02-02" {
		t.Errorf("taken %v", sn.Taken)
	}
	if e := sn.Items[0].Anchor.Entry; e == nil || e.Entry.Title != "Keep A" {
		t.Errorf("an entry with its kind in front resolves: %+v", sn.Items[0].Anchor)
	}
	explained := func(i int) []string {
		var out []string
		for _, r := range sn.Items[i].ExplainedBy {
			out = append(out, r.Plan.Name+": "+r.Entry.Title)
		}
		return out
	}
	if got := explained(1); len(got) != 1 || got[0] != "one: Keep A" {
		t.Errorf("A explained by %v", got)
	}
	if got := explained(2); len(got) != 1 || got[0] != "two: Keep B" {
		t.Errorf("B explained by %v, not by A's entry", got)
	}
	if n, code := sn.Unexplained(); n != 0 || code != 2 {
		t.Errorf("unexplained %d of %d", n, code)
	}
	if len(sn.Since) != 1 || sn.Since[0].Entry.Title != "Keep B" {
		t.Errorf("since: %v", sn.Since)
	}
	if len(sn.Earlier) != 1 || sn.Earlier[0].View != "first view. More." {
		t.Errorf("earlier: %+v", sn.Earlier)
	}
	var page, list string
	for _, p := range RenderSite(s, Guide{}) {
		switch p.Href {
		case "snapshots/topic/":
			page = p.HTML
		case "snapshots/":
			list = p.HTML
		}
	}
	for _, want := range []string{`itemprop="unexplained">0<`, `itemprop="explainedBy"`, `itemprop="since"`, `itemprop="earlier"`, `itemprop="viewSource">t<`} {
		if !strings.Contains(page, want) {
			t.Errorf("snapshot page lacks %s", want)
		}
	}
	if !strings.Contains(list, `itemprop="snapshotView">second view.<`) {
		t.Errorf("list page:\n%s", list)
	}

	// check reads a snapshot and a lens from the working tree.
	c, err := CheckDoc(s, root, "snapshots/topic.md")
	if err != nil || c.Kind != "snapshot" || c.Failed() != 0 || len(c.Anchors) != 3 {
		t.Errorf("check on the snapshot: %v %+v", err, c)
	}
	write("drafts/lenses/l.md", "# L\n\n- `plans/2026-01-01-one.md › Keep `A``\n- `code.go`\n- `plans/2026-01-01-one.md`\n")
	c, err = CheckDoc(s, root, "drafts/lenses/l.md")
	if err != nil {
		t.Fatal(err)
	}
	var statuses []string
	for _, a := range c.Anchors {
		statuses = append(statuses, a.Status)
	}
	if strings.Join(statuses, " ") != "no-entry no-plan found" || !strings.Contains(c.Report(), "double-backtick") {
		t.Errorf("check on the lens: %v\n%s", statuses, c.Report())
	}
}
