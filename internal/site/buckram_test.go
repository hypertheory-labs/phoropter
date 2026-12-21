package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// buckram: anchors with a quote follow a rename too, even when the file
// changed too much over the range for git to call the whole range a rename,
// and a section anchor with a quote follows its file, whole when its section
// was gone before the rename.
func TestBuckramQuotesFollowRenames(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	write("guide.md", "# Guide\n\n## Part\n\nThe quoted line.\n\n## Gone\n\nSoon gone.\n")
	base := commit("2026-01-01T00:00:00Z", "start")
	write("plans/2026-01-02-one.md", "---\nbase: "+base[:7]+"\n---\n\n# One\n\n## Decision: The line\n- where: `guide.md`\n- quote: `The quoted line.`\n\n**Because (t):** yes.\n\n## Decision: The part\n- where: `guide.md › Part`\n- quote: `The quoted line.`\n\n**Because (t):** yes.\n\n## Decision: The gone part\n- where: `guide.md › Gone`\n- quote: `Soon gone.`\n\n**Because (t):** yes.\n")
	commit("2026-01-02T00:00:00Z", "plan")
	// Rewrite nearly everything but the quoted line, so the range as a whole
	// isn't a rename to git.
	var b strings.Builder
	b.WriteString("# Guide, rewritten\n\n## Part\n\nThe quoted line.\n\n")
	for i := 0; i < 40; i++ {
		b.WriteString("## Section " + strings.Repeat("x", i) + "\n\nNew text, all of it different.\n\n")
	}
	write("guide.md", b.String())
	commit("2026-01-03T00:00:00Z", "rewrite")
	os.MkdirAll(filepath.Join(root, "published"), 0o755)
	git("mv", "guide.md", "published/guide.md")
	commit("2026-01-04T00:00:00Z", "move")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	es := s.Plans[0].Doc.Entries
	gen := func(i int) *View {
		vs := es[i].Resolved[0].Views
		if len(vs) == 0 {
			t.Fatalf("entry %d has no views", i)
		}
		return vs[len(vs)-1]
	}
	if v := gen(0); v.Trace == nil || v.Trace.File != "published/guide.md" || v.Trace.How != "moved" || v.Trace.From != 5 {
		t.Errorf("a quote follows its file's rename: %+v", v.Trace)
	}
	if v := gen(1); v.Trace == nil || v.Trace.How != "renamed" || v.Trace.File != "published/guide.md" || v.Trace.From != 3 || v.Trace.To != 5 {
		t.Errorf("a section with a quote follows to its section: %+v", v.Trace)
	}
	if v := gen(2); v.Trace == nil || v.Trace.How != "renamed" || v.Trace.File != "published/guide.md" || v.Trace.From != 1 {
		t.Errorf("a section gone before the rename follows to the file: %+v", v.Trace)
	}
	if hits := Affected(s, InFiles([]string{"published/guide.md"})); len(hits) != 3 {
		t.Errorf("affected finds all three: %d", len(hits))
	}
}
