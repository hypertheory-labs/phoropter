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
// tempRepo is a git repository in a temp dir, with commits at given times.
func tempRepo(t *testing.T) (root string, git func(...string) string, write func(f, text string), commit func(at, msg string) string) {
	t.Helper()
	root = t.TempDir()
	when := "2026-01-01T00:00:00Z"
	git = func(args ...string) string {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
		return strings.TrimSpace(string(out))
	}
	write = func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	commit = func(at, msg string) string {
		when = at
		git("add", ".")
		git("commit", "-q", "-m", msg)
		return git("rev-parse", "HEAD")
	}
	git("init", "-q")
	return
}

func TestSnapshotFacts(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	_ = git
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

	// check reads a snapshot from the working tree.
	c, err := CheckDoc(s, root, "snapshots/topic.md")
	if err != nil || c.Kind != "snapshot" || c.Failed() != 0 || len(c.Anchors) != 3 {
		t.Errorf("check on the snapshot: %v %+v", err, c)
	}
	// barathea: a lens is the workshop's, so check doesn't read one.
	write("drafts/lenses/l.md", "# L\n\n- `plans/2026-01-01-one.md`\n")
	if _, err := CheckDoc(s, root, "drafts/lenses/l.md"); err == nil {
		t.Errorf("check should say a lens isn't something it reads")
	}
	write("snapshots/broken.md", "# B\n\n**View (t):** v.\n\n- `plans/2026-01-01-one.md › Keep `A``\n")
	if c, err := CheckDoc(s, root, "snapshots/broken.md"); err != nil || c.Failed() != 1 || !strings.Contains(c.Report(), "double-backtick") {
		t.Errorf("a reference cut short by a backtick says how to fix it: %v", err)
	}
}

// cheviot: what touches a view's ground.
func TestSnapshotTouches(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n\nfunc A() {}\n")
	write("ground.go", "package x\n")
	write("notes.md", "# Notes\n\n## Here\n\nhere\n\n## There\n\nthere\n")
	write("other.go", "package x\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Stand here\n- where: `ground.go`\n\n**Because (t):** yes.\n\n## Decision: Here\n- where: `notes.md › Notes › Here`\n\n**Because (t):** yes.\n")
	write("snapshots/small.md", "---\nat: HEAD\n---\n\n# Small\n\n**View (t):** small view. More.\n\n- `code.go`\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	write("snapshots/big.md", "---\nat: "+first[:7]+"\n---\n\n# Big\n\n**View (t):** big view.\n\n- `plans/2026-01-01-one.md › Stand here`\n- `code.go`\n    quote: `func A() {}`\n- `snapshots/small.md`\n- `plans/2026-01-01-one.md › Here`\n")
	commit("2026-01-02T00:00:00Z", "take")
	// After at: one's as-built (its plan came before), and a new plan.
	write("plans/2026-01-01-one.as-built.md", "---\nhead: HEAD\n---\n\n# One, as built\n\n## Chose: Touch A\n- where: `code.go`\n- quote: `func A() {}`\n")
	write("plans/2026-02-01-two.md", "---\nbase: none\n---\n\n# Two\n\n## Decision: On the ground\n- where: `ground.go`\n\n**Because (t):** yes.\n\n## Decision: Weigh the view\n- where: `snapshots/big.md`\n\n**Because (t):** yes.\n\n## Decision: There\n- where: `notes.md › Notes › There`\n\n**Because (t):** no.\n\n## Decision: Elsewhere\n- where: `other.go`\n\n**Because (t):** no.\n")
	commit("2026-02-01T00:00:00Z", "two")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	var big *Snapshot
	for _, sn := range s.Snapshots {
		if sn.Name == "big" {
			big = sn
		}
	}
	if big == nil {
		t.Fatal("no big snapshot")
	}
	got := map[string]string{}
	for _, r := range big.Since {
		got[r.Entry.Title] = r.Touch.Why()
	}
	want := map[string]string{
		"Touch A":        "anchors at evidence code.go",
		"On the ground":  "anchors where evidence plans/2026-01-01-one.md › Stand here is anchored",
		"Weigh the view": "anchors at the snapshot itself",
	}
	if len(got) != len(want) {
		t.Errorf("since: %v", got)
	}
	for k, v := range want {
		if got[k] != v {
			t.Errorf("since %q: %q, want %q", k, got[k], v)
		}
	}
	small := big.Items[2]
	if !small.IsSnapshot() || small.IsCode() || small.Snapshot == nil || small.Snapshot.Name != "small" {
		t.Errorf("snapshot evidence: %+v", small)
	}
	if n, code := big.Unexplained(); code != 1 || n != 0 {
		t.Errorf("unexplained %d of %d: a snapshot isn't code", n, code)
	}
	var page string
	for _, p := range RenderSite(s, Guide{}) {
		if p.Href == "snapshots/big/" {
			page = p.HTML
		}
	}
	if !strings.Contains(page, `itemprop="snapshotEvidence" href="../../snapshots/small/">Small</a>, whose view is: small view.`) {
		t.Errorf("big's page doesn't show small as a snapshot:\n%s", page)
	}

	// check on a draft names what it touches.
	write("drafts/plan.draft.md", "---\nbase: HEAD\n---\n\n# D\n\n## Decision: Near\n- where: `ground.go`\n\n## Decision: Far\n- where: `other.go`\n")
	c, err := CheckDoc(s, root, "drafts/plan.draft.md")
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Anchors) != 2 || len(c.Anchors[0].Touches) != 1 || len(c.Anchors[1].Touches) != 0 {
		t.Fatalf("touches: %+v", c.Anchors)
	}
	if r := c.Report(); !strings.Contains(r, "a snapshot rests on this: Big (snapshots/big.md, anchors where evidence") {
		t.Errorf("report:\n%s", r)
	}
	if h := touchedHTML(s, "draft/", c.Anchors[0].Anchor); !strings.Contains(h, `itemprop="touchesSnapshot" href="../snapshots/big/"`) {
		t.Errorf("draft page: %s", h)
	}
}
