package site

import (
	"path/filepath"
	"testing"
)

// mousseline (issue #15): a root file whose name is a page phoropter writes
// itself gets its page under not-a-path/, and the site builds. Deeper down,
// index.html keeps its readable address.
func TestARootIndexHTMLBuilds(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("index.html", "<!doctype html>\n<div id=\"root\"></div>\n")
	write("docs/index.html", "<p>docs</p>\n")
	write("not-a-path", "odd\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n"+
		"## Decision: The entry page\n- where: `index.html`\n- quote: `<div id=\"root\"></div>`\n\n**Because (t):** yes.\n\n"+
		"## Decision: The docs page\n- where: `docs/index.html`\n\n**Because (t):** yes.\n\n"+
		"## Decision: An odd name\n- where: `not-a-path`\n\n**Because (t):** yes.\n")
	commit("2026-01-01T00:00:00Z", "one")

	repo := &Repo{Dir: root}
	s, _, err := Build(repo, "HEAD", filepath.Join(t.TempDir(), "site"), NewStore(repo, t.TempDir(), nil), testGuide)
	if err != nil {
		t.Fatalf("the site should build: %v", err)
	}
	want := map[string]string{
		"index.html":      "files/not-a-path/index-html/",
		"docs/index.html": "files/docs/index.html/",
		"not-a-path":      "files/not-a-path/not-a-path/",
	}
	for _, p := range s.Places {
		if w, ok := want[p.Full]; ok {
			if p.Href != w {
				t.Errorf("%s: page at %s, want %s", p.Full, p.Href, w)
			}
			delete(want, p.Full)
		}
	}
	for f := range want {
		t.Errorf("no place for %s", f)
	}
}

func TestAddressReserved(t *testing.T) {
	for p, want := range map[string]bool{
		"index.html": true, "Index.HTML": true, "not-a-path": true, "NOT-A-PATH/x.go": true,
		"docs/index.html": false, "index.htm": false, "src/main.ts": false,
	} {
		if got := addressReserved(p); got != want {
			t.Errorf("addressReserved(%q) = %v, want %v", p, got, want)
		}
	}
}
