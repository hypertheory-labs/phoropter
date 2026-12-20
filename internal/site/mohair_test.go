package site

import (
	"strings"
	"testing"
)

// mohair (#20): a view's source takes balanced parentheses; check fails a
// snapshot with no view; a file in the working tree but not at HEAD is
// uncommitted, not missing; a reference cut short by a backtick gets its
// corrected line; check and the site say "view".
func TestMohairChecksAViewAsAView(t *testing.T) {
	if sn := ParseSnapshot("# T\n\n**View (Jeff, after a trial (two weeks)):** it holds.\n\n- `a.go`\n"); sn.ViewSource != "Jeff, after a trial (two weeks)" || sn.View != "it holds." {
		t.Errorf("balanced parentheses in the source: %q %q", sn.ViewSource, sn.View)
	}

	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n\nfunc A() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep `A` here\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	write("snapshots/old.md", "# Old\n\n**View (t):** old.\n\n- `code.go`\n")
	commit("2026-01-01T00:00:00Z", "one")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}

	write("snapshots/noview.md", "# No view\n\n**View (a quote (b) c (d (e))):** too deep.\n\n- `code.go`\n")
	c, err := CheckDoc(s, root, "snapshots/noview.md")
	if err != nil || c.Failed() != 1 || !strings.Contains(c.Report(), "isn't a view") {
		t.Errorf("a snapshot with no view fails: %v\n%s", err, c.Report())
	}
	if !strings.HasPrefix(c.Report(), "snapshots/noview.md, a view, kept as a snapshot,") {
		t.Errorf("check says view first:\n%s", c.Report())
	}

	write("snapshots/new.md", "# New\n\n**View (t):** new.\n\n- `code.go`\n")
	write("snapshots/cites.md", "# Cites\n\n**View (t):** cites.\n\n- `snapshots/new.md`\n- `snapshots/old.md`\n- `snapshots/gone.md`\n")
	c, _ = CheckDoc(s, root, "snapshots/cites.md")
	if len(c.Anchors) != 3 || c.Anchors[0].Status != "uncommitted" || c.Anchors[2].Status != "no-file" || c.Failed() != 1 {
		t.Errorf("a new view is uncommitted, a missing one no-file:\n%s", c.Report())
	}

	write("snapshots/ticks.md", "# Ticks\n\n**View (t):** ticks.\n\n- `plans/2026-01-01-one.md › Keep `A` here` with a note\n")
	c, _ = CheckDoc(s, root, "snapshots/ticks.md")
	if c.Failed() != 1 || !strings.Contains(c.Report(), "\n- `` plans/2026-01-01-one.md › Keep `A` here `` with a note\n") {
		t.Errorf("the corrected line is printed:\n%s", c.Report())
	}

	if h := home(s).HTML; !strings.Contains(h, `<span itemprop="title">views</span>`) || !strings.Contains(h, "1 view</data>") {
		t.Errorf("the home lists views")
	}
	if p := SnapshotPage(s, s.Snapshots[0]).HTML; !strings.Contains(p, `<a rel="up" href="../">views</a>`) {
		t.Errorf("a view's up link says views")
	}
}
