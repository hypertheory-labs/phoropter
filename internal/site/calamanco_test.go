package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// calamanco: an anchor with no quote follows its file through the renames
// git saw, new anchors and heading paths included, and what's anchored at
// the file now counts it.
func TestCalamancoFollowsRenames(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	write("notes/a.md", "# A\n\nOne.\n")
	write("notes/c.md", "# C\n\n## Part\n\nTwo.\n\n## Other\n\nThree.\n")
	base := commit("2026-01-01T00:00:00Z", "start")
	write("plans/2026-01-02-one.md", "---\nbase: "+base[:7]+"\n---\n\n# One\n\n## Decision: A stays\n- where: `notes/a.md`\n\n**Because (t):** yes.\n\n## Decision: B is made\n- where (new): `notes/b.md`\n\n**Because (t):** yes.\n\n## Decision: The part\n- where: `notes/c.md › Part`\n\n**Because (t):** yes.\n")
	commit("2026-01-02T00:00:00Z", "plan")
	write("notes/b.md", "# B\n\nMade.\n")
	commit("2026-01-03T00:00:00Z", "work")
	os.MkdirAll(filepath.Join(root, "guides"), 0o755)
	os.MkdirAll(filepath.Join(root, "published"), 0o755)
	git("mv", "notes/a.md", "guides/a.md")
	git("mv", "notes/b.md", "notes/b2.md")
	git("mv", "notes/c.md", "notes/d.md")
	commit("2026-01-04T00:00:00Z", "move once")
	git("mv", "notes/b2.md", "published/b.md")
	commit("2026-01-05T00:00:00Z", "move twice")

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
	if v := gen(0); v.Status != "no-file" || v.Trace == nil || v.Trace.How != "renamed" || v.Trace.File != "guides/a.md" || v.Trace.From != 1 || v.Trace.To != 3 {
		t.Errorf("an unquoted anchor follows its file: %+v %+v", v, v.Trace)
	}
	if v := gen(1); v.Trace == nil || v.Trace.File != "published/b.md" {
		t.Errorf("a new anchor follows two renames: %+v", v.Trace)
	}
	if v := gen(2); v.Trace == nil || v.Trace.File != "notes/d.md" || v.Trace.From != 3 || v.Trace.To != 5 {
		t.Errorf("a heading path follows to its section: %+v", v.Trace)
	}
	if len(s.Guides) != 1 || len(s.Guides[0].RestsOn) != 1 {
		t.Errorf("the guide rests on the followed anchor: %+v", s.Guides)
	}
	if len(s.Published) != 1 || len(s.Published[0].RestsOn) != 1 {
		t.Errorf("the published thing rests on the followed new anchor")
	}
	hits := Affected(s, InFiles([]string{"published/b.md"}))
	if len(hits) != 1 || !strings.Contains(LensLine(hits[0]), "the file is `published/b.md` now, renamed") || strings.Contains(LensLine(hits[0]), "quote") {
		t.Errorf("affected finds it, and says renamed, not quote: %v", hits)
	}
}
