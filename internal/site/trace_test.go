package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestMapLines(t *testing.T) {
	// old 1..10; 2–3 replaced by 3 lines; 6 deleted; 2 lines inserted after 8.
	hunks := []DiffHunk{{2, 2, 2, 3}, {6, 1, 6, 0}, {8, 0, 9, 2}}
	for _, c := range []struct {
		lo, hi int
		want   Mapped
	}{
		{1, 1, Mapped{"same", 1, 1}},
		{3, 3, Mapped{"replaced", 2, 4}},
		{4, 5, Mapped{"same", 5, 6}},
		{6, 6, Mapped{"removed", 7, 6}},
		{7, 7, Mapped{"same", 7, 7}},
		{8, 9, Mapped{"replaced", 8, 11}}, // an insertion inside the range
		{10, 10, Mapped{"same", 12, 12}},
	} {
		if got := MapLines(hunks, c.lo, c.hi); got != c.want {
			t.Errorf("%d–%d: %+v, want %+v", c.lo, c.hi, got, c.want)
		}
	}
}

func TestLikeness(t *testing.T) {
	q := "func since(s *Site, sn *Snapshot) []EntryRef {"
	if likeness(q, "func since(s *Site, sn *Snapshot) []SinceRef {") <= likeness(q, "// since is every entry in a plan or as-built") {
		t.Error("the new signature should be more like the old one than its comment")
	}
}

func TestTraceQuote(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	write("a.go", "package x\n\nfunc A() {\n\tsay(\"old words\")\n}\n\nfunc Stays() {\n\tsame()\n}\n\nfunc Gone() {\n\tbye(\"going away soon\")\n}\n")
	write("b.go", "package x\n\nfunc Moving() {\n\tstay(\"this line moves files\")\n}\n")
	write("old/name.go", "package x\n\nfunc Renamed() {\n\tkeep(\"renamed with its file\")\n}\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	write("a.go", "package x\n\n// A says it.\nfunc A() {\n\tsay(\"new words\")\n}\n\nfunc Stays() {\n\tsame()\n}\n")
	write("b.go", "package x\n")
	write("c.go", "package x\n\nfunc Moving() {\n\tstay(\"this line moves files\")\n}\n")
	write("plans/2026-01-01-p.md", "quotes `stay(\"this line moves files\")` too\n")
	os.MkdirAll(filepath.Join(root, "new"), 0o755)
	git("mv", "old/name.go", "new/name.go")
	second := commit("2026-01-02T00:00:00Z", "two")
	repo := &Repo{Dir: root}
	from := Commit{SHA: first, Short: first[:7]}
	to := Commit{SHA: second, Short: second[:7]}

	tr := TraceQuote(repo, "a.go", `say("old words")`, from, to)
	if tr == nil || tr.How != "replaced" || tr.File != "a.go" || tr.Marked != 5 {
		t.Errorf("replaced: %+v", tr)
	}
	if !strings.Contains(tr.Words(from), "Since `"+first[:7]+"`, its lines were replaced by `a.go` line 5.") {
		t.Errorf("words: %s", tr.Words(from))
	}
	tr = TraceQuote(repo, "a.go", `bye("going away soon")`, from, to)
	if tr == nil || tr.How != "removed" || tr.File != "a.go" {
		t.Errorf("removed: %+v", tr)
	}
	tr = TraceQuote(repo, "b.go", `stay("this line moves files")`, from, to)
	if tr == nil || tr.How != "moved" || tr.File != "c.go" || tr.From != 4 || tr.Others != 0 {
		t.Errorf("moved elsewhere, not into the plan that quotes it: %+v", tr)
	}
	tr = TraceQuote(repo, "old/name.go", `keep("renamed with its file")`, from, to)
	if tr == nil || tr.How != "moved" || tr.File != "new/name.go" {
		t.Errorf("renamed: %+v", tr)
	}
	if TraceQuote(repo, "a.go", "never there", from, to) != nil {
		t.Error("a quote that was never found has nothing to trace")
	}

	// Through the site: the generated view carries the trace, and affected
	// places the entry at the lines it became.
	write("plans/2026-01-03-q.md", "---\nbase: "+first[:7]+"\n---\n\n# Q\n\n## Decision: Say it\n- where: `a.go`\n- quote: `say(\"old words\")`\n\n**Because (t):** yes.\n")
	commit("2026-01-03T00:00:00Z", "q")
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	var page string
	for _, p := range RenderSite(s, Guide{}) {
		if p.Href == "plans/q/" {
			page = p.HTML
		}
	}
	for _, want := range []string{`itemprop="trace" itemscope`, `<meta itemprop="how" content="replaced">`, `<meta itemprop="markedLine" content="5">`, `itemprop="status">not-found<`} {
		if !strings.Contains(page, want) {
			t.Errorf("plan page lacks %s", want)
		}
	}
	hits := Affected(s, InFiles([]string{"a.go"}))
	if len(hits) != 1 || hits[0].Trace == nil || hits[0].Line != 5 || !strings.Contains(LensLine(hits[0]), "last found at `"+first[:7]+"`") || !strings.Contains(LensLine(hits[0]), "; its lines were replaced by `a.go` line 5") {
		t.Errorf("affected: %+v", hits)
	}
}
