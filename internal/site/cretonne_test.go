package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// cretonne: a citation is its own line, names a commit or fails, is never
// resolved, and shows on plan and snapshot pages as an item the profile names.
func TestCretonneParseCite(t *testing.T) {
	full := "eb96a10de0b6a3f1c4e8f2d0a9b7c6e5d4f3a2b1"
	cases := []struct{ in, url, commit, status string }{
		{"`https://x.dev/plans/a/` at `eb96a10`", "https://x.dev/plans/a/", "eb96a10", "external"},
		{"`https://github.com/o/r/blob/" + full + "/a.md`", "https://github.com/o/r/blob/" + full + "/a.md", full, "external"},
		{"`https://github.com/o/r/blob/main/a.md`", "https://github.com/o/r/blob/main/a.md", "", "no-commit"},
		{"https://x.dev/", "", "", "unreadable"},
		{"`plans/x.md`", "plans/x.md", "", "unreadable"},
	}
	for _, c := range cases {
		got := ParseCite(c.in)
		if got.URL != c.url || got.Commit != c.commit || got.Status() != c.status {
			t.Errorf("%s: %+v %s", c.in, got, got.Status())
		}
	}
}

func TestCretonneCitesInPlansAndSnapshots(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("a.md", "# A\n")
	base := commit("2026-01-01T00:00:00Z", "start")
	plan := "---\nbase: " + base[:7] + "\n---\n\n# One\n\n## Decision: Theirs and ours\n- where: `a.md`\n- cites: `https://x.dev/plans/a/` at `eb96a10`\n\n**Because (t):** yes.\n\n## Decision: Only theirs\n- cites: `https://x.dev/plans/b/`\n\n**Because (t):** yes.\n"
	write("plans/2026-01-02-one.md", plan)
	write("snapshots/v.md", "---\nat: "+base[:7]+"\n---\n\n# V\n\n**View (t):** a view.\n\n- `a.md`\n- `https://x.dev/snapshots/k/` at `eb96a10`\n    their modes.\n")
	commit("2026-01-02T00:00:00Z", "plan")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	es := s.Plans[0].Doc.Entries
	if len(es[0].Anchors) != 1 || len(es[0].Cites) != 1 || len(es[1].Anchors) != 0 || len(es[1].Cites) != 1 {
		t.Fatalf("cites parsed beside anchors: %+v %+v", es[0].Entry, es[1].Entry)
	}
	page := planPage(s, s.Plans[0]).HTML
	if strings.Count(page, `itemprop="cites"`) != 2 || !strings.Contains(page, `<data itemprop="commit" value="eb96a10">`) || !strings.Contains(page, `href="https://x.dev/plans/b/"`) {
		t.Errorf("the plan page shows each citation")
	}
	sn := s.Snapshots[0]
	if sn.Items[1].Cite == nil || sn.Items[1].Anchor != nil || sn.Items[1].Note != "their modes." || sn.Items[0].Anchor == nil {
		t.Errorf("a snapshot's citation isn't resolved, and keeps its note: %+v", sn.Items[1])
	}
	if !strings.Contains(SnapshotPage(s, sn).HTML, `itemprop="cites"`) {
		t.Errorf("the snapshot page shows the citation")
	}

	c, err := CheckDoc(s, root, "plans/2026-01-02-one.md")
	if err != nil {
		t.Fatal(err)
	}
	rep := c.Report()
	if c.Failed() != 1 || !strings.Contains(rep, "external   cites `https://x.dev/plans/a/` at `eb96a10`") || !strings.Contains(rep, "no-commit") || !strings.Contains(rep, "Decision: Only theirs") {
		t.Errorf("check reports citations, failing the one with no commit:\n%s", rep)
	}
	os.WriteFile(filepath.Join(root, "snapshots/v.md"), []byte("---\nat: x\n---\n\n# V\n\n**View (t):** a view.\n\n- `https://x.dev/k/`\n- `a.md`\n"), 0o644)
	c, _ = CheckDoc(s, root, "snapshots/v.md")
	rep = c.Report()
	if c.Failed() != 1 || !strings.Contains(rep, "  1. no-commit") || !strings.Contains(rep, "  2. no-quote") {
		t.Errorf("a snapshot's references keep their numbers around a citation:\n%s", rep)
	}
}
