package site

import (
	"strconv"
	"strings"
	"testing"
)

// kasuri: a doc in docs/ is listed and gets a page beside guides/' ones, and
// its page says what rests on each passage, in the order the passages fall
// in it now, whatever order the entries were written in.
func TestADocSaysWhatRestsOnEachPassage(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("init.go", "package main\n\n// init never edits the instructions file\nfunc initRepo() {}\n")
	write("docs/start.md", "# Starting\n\nFirst, commit something.\n\n## Init\n\nInit writes a draft,\nand never edits your instructions file.\n\n## Later\n\nRun hello.\n")
	write("guides/old.md", "# Old\n\nStill read.\n")
	base := commit("2026-01-01T00:00:00Z", "code and docs")[:7]
	write("plans/2026-01-02-alpha.md", "---\nbase: "+base+"\n---\n\n# Alpha\n\n"+
		"## Decision: Hello is the start\n- where: `docs/start.md › Later`\n- quote: `Run hello.`\n\n**Because (t):** it is.\n\n"+
		"## Decision: Init never edits the instructions file\n- where: `docs/start.md › Init`\n- quote: `never edits your instructions file`\n- where: `init.go`\n- quote: `init never edits the instructions file`\n\n**Because (t):** it's yours.\n\n"+
		"## Decision: The doc as a whole\n- where: `docs/start.md`\n\n**Because (t):** it exists.\n\n"+
		"## Decision: A sentence that left\n- where: `docs/start.md`\n- quote: `First, commit something.`\n\n**Because (t):** it did.\n")
	commit("2026-01-02T00:00:00Z", "alpha")
	write("docs/start.md", "# Starting\n\n## Init\n\nInit writes a draft,\nand never edits your instructions file.\n\n## Later\n\nRun hello.\n")
	commit("2026-01-03T00:00:00Z", "the first sentence goes")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Guides) != 2 {
		t.Fatalf("docs and guides: %+v", s.Guides)
	}
	var d *RepoGuide
	for _, g := range s.Guides {
		if g.File == "docs/start.md" {
			d = g
		}
	}
	if d == nil || d.Href != "docs/start/" {
		t.Fatalf("docs/start.md should be at docs/start/: %+v", d)
	}
	if len(d.RestsOn) != 4 {
		t.Errorf("rests on: %d", len(d.RestsOn))
	}
	var got []string
	for _, p := range d.Passages {
		got = append(got, strings.Join(p.Path, "›")+"|"+p.Quote+"|"+strconv.Itoa(p.Line)+"|"+p.Entries[0].Entry.Title)
	}
	want := []string{
		"Init|never edits your instructions file|6|Init never edits the instructions file",
		"Later|Run hello.|10|Hello is the start",
		"|First, commit something.|0|A sentence that left",
	}
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Errorf("passages:\n%s\nwant:\n%s", strings.Join(got, "\n"), strings.Join(want, "\n"))
	}
	page := GuidePage(s, d).HTML
	for _, w := range []string{`<section id="passages">`, `itemprop="passageEntry"`, `<data itemprop="line" value="6">`, `not found in it now`, `<a rel="up" href="../../docs/">docs</a>`} {
		if !strings.Contains(page, w) {
			t.Errorf("doc page lacks %s", w)
		}
	}
	list := GuidesPage(s).HTML
	if !strings.Contains(list, `href="../docs/start/"`) || !strings.Contains(list, `href="../guides/old/"`) {
		t.Errorf("docs/ should list both folders:\n%s", list)
	}
}
