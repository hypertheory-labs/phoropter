package site

import (
	"strings"
	"testing"
)

// damassin: phoropter's docs reach every site, at phoropter/<name>/, after the
// repository's own as "From phoropter", in the order phoropter's index links
// them; a copy the repository already has stands instead; and links between
// them go to where this site serves each.
func TestPhoroptersDocsReachEverySite(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("docs/ours.md", "# Ours\n\nOur own.\n")
	write("adopted/kept.md", "# Kept\n\nAs it was.\n")
	commit("2026-01-01T00:00:00Z", "docs")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	index := "# P\n\n- [About](../published/what-phoropter-is.md)\n- [Round](../published/housekeeping.md)\n- [Guide](../published/guide.md)\n"
	docs := EmbeddedDocsInOrder(index, map[string]string{
		"guide":             "# Working with plans\n\nThe contract.\n",
		"what-phoropter-is": "# What phoropter is\n\nThe idea.\n",
		"housekeeping":      "# How does a round go?\n\nSee [the guide](guide.md) and [nothing](nowhere.md).\n\n## In order\n\nSteps.\n",
		"kept":              "# Kept\n\nAs it was.\n",
		"words":             "# Words\n\nWhat they mean.\n",
	})
	var names []string
	for _, d := range docs {
		names = append(names, d.Name)
	}
	if got, want := strings.Join(names, ","), "what-phoropter-is,housekeeping,guide,kept,words"; got != want {
		t.Errorf("order: %s, want %s", got, want)
	}
	pages := RenderSite(s, Guide{Markdown: "# Guide\n", Version: "v1", About: "# About\n", Docs: docs})
	byHref := map[string]string{}
	for _, p := range pages {
		byHref[p.Href] = p.HTML
	}
	round := byHref["phoropter/housekeeping/"]
	if round == "" {
		t.Fatalf("no page at phoropter/housekeeping/")
	}
	for _, w := range []string{
		`itemprop="publishedPage"`, `<span itemprop="fromPhoropter">v1</span>`,
		`href="../../guide/"`, `href="nowhere.md"`,
		`<h3 itemprop="title">From phoropter</h3>`,
		`<a itemprop="heading" href="#in-order">In order</a>`,
		`<a rel="prev" itemprop="prev" href="../../about/">← What phoropter is</a>`,
	} {
		if !strings.Contains(round, w) {
			t.Errorf("phoropter/housekeeping/ should have %s", w)
		}
	}
	if !strings.Contains(byHref["about/"], `itemprop="fromPhoropter"`) {
		t.Errorf("about/ should be one of phoropter's docs now")
	}
	if strings.Contains(round, `href="../../phoropter/kept/"`) {
		t.Errorf("an adopted copy stands instead of phoropter's own")
	}
	var order []string
	for _, g := range DocsInOrder(s) {
		order = append(order, g.Title)
	}
	if got, want := strings.Join(order, ", "), "Ours, What phoropter is, How does a round go?, Working with plans, Words"; got != want {
		t.Errorf("docs: %s\nwant: %s", got, want)
	}
}

// A heading with code in it is named in a heading path as it reads, without
// backticks, and its passage is still found (damassin found it on onboarding).
func TestAPassageUnderAHeadingWithCode(t *testing.T) {
	text := "# Doc\n\n## 2. `phoropter init` looks\n\nIt leaves it alone.\n"
	if got := passageLine(text, []string{"2. phoropter init looks"}, "leaves it alone"); got != 5 {
		t.Errorf("line: %d, want 5", got)
	}
}
