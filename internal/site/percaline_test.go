package site

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// percaline: anything under published/ is published; its page is a guide's,
// with the views facing it and where to fetch it; check fails a link that
// leaves published/.
func TestPercalinePublishes(t *testing.T) {
	root, git, write, commit := tempRepo(t)
	git("remote", "add", "origin", "git@github.com:acme/widgets.git")
	write("src/asked.cs", "class Asked {}\n")
	write("published/intent.md", "# Intent\n\nSomeone asks, somebody decides.\n\nBuilt in [Asked](https://github.com/acme/widgets/blob/main/src/asked.cs), with [titles](titles.md).\n")
	write("published/titles.md", "# Titles\n\nWhat we promise.\n")
	write("published/wire/data.json", "{\"id\": 1}\n")
	commit("2026-01-01T00:00:00Z", "publish")
	write("plans/2026-01-02-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Ids are made by whoever asks\n- where: `published/intent.md`\n- quote: `Someone asks, somebody decides.`\n\n**Because (t):** yes.\n")
	write("snapshots/intent.md", "# We promise intent\n\n**View (t):** we keep it.\n\n- `published/intent.md`\n")
	head := commit("2026-01-02T00:00:00Z", "plan and view")

	repo := &Repo{Dir: root}
	out := t.TempDir()
	s, _, err := Build(repo, "HEAD", out, NewStore(repo, t.TempDir(), nil), Guide{Markdown: "# Guide\n"})
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Published) != 3 {
		t.Fatalf("three published things: %d", len(s.Published))
	}
	var intent, data *Published
	for _, p := range s.Published {
		switch p.File {
		case "published/intent.md":
			intent = p
		case "published/wire/data.json":
			data = p
		}
	}
	if intent == nil || data == nil || data.Href != "published/wire/data-json/" || data.Kind != "text" {
		t.Fatalf("addresses keep folders, and a non-markdown extension: %+v", data)
	}
	if want := "https://raw.githubusercontent.com/acme/widgets/" + head + "/published/intent.md"; intent.Source != want {
		t.Errorf("source: %q, want %q", intent.Source, want)
	}
	page := PublishedPage(s, intent).HTML
	for _, want := range []string{`itemprop="publishedPage"`, `itemprop="facedBy"`, `itemprop="snapshotView">we keep it.<`, `itemprop="restsOn"`, `<a itemprop="copy" href="intent.md">`, `itemprop="source"`, `<a rel="up" href="../../published/">published</a>`} {
		if !strings.Contains(page, want) {
			t.Errorf("the page lacks %s", want)
		}
	}
	if b, err := os.ReadFile(filepath.Join(out, "published/wire/data-json/data.json")); err != nil || string(b) != "{\"id\": 1}\n" {
		t.Errorf("the bytes go beside the page: %v %q", err, b)
	}
	if !strings.Contains(home(s).HTML, `<data itemprop="count" value="3">3 things</data>`) {
		t.Errorf("the home counts what's published")
	}
	if !strings.Contains(PublishedListPage(s).HTML, `itemprop="published"`) {
		t.Errorf("the list")
	}
	if href, ok, _ := PageOf(s, "published/intent.md"); !ok || href != intent.Href {
		t.Errorf("a published file has a page: %q", href)
	}

	write("published/leaky.md", "# Leaky\n\nSee [the code](../src/asked.cs), [root](/src/asked.cs), [here](#x), [sib](./titles.md#a) and [ok](https://x.dev).\n\n[ref]: ../README.md\n")
	c, err := CheckDoc(s, root, "published/leaky.md")
	if err != nil || c.Kind != "published" || len(c.Links) != 3 || c.Failed() != 3 {
		t.Fatalf("three links leave published/: %v %+v", err, c)
	}
	if r := c.Report(); !strings.Contains(r, "../src/asked.cs") || !strings.Contains(r, "dangle in someone else's copy") {
		t.Errorf("report:\n%s", r)
	}
	if c, _ := CheckDoc(s, root, "published/intent.md"); c.Failed() != 0 {
		t.Errorf("absolute and sibling links are fine: %v", c.Links)
	}

	for web, want := range map[string]string{
		"https://codeberg.org/a/b":    "https://codeberg.org/a/b/raw/commit/abc/published/x.md",
		"https://git.example.dev/a/b": "",
		"":                            "",
	} {
		if got := rawURL(web, "abc", "published/x.md"); got != want {
			t.Errorf("rawURL(%q) = %q, want %q", web, got, want)
		}
	}
}
