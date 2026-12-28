package site

import (
	"strings"
	"testing"
)

// lisere: docs/index.md orders the docs and groups them, a published thing it
// links takes its place, docs it doesn't link follow by title, a doc's page
// carries where it falls and the docs either side, and a doc's relative links
// go to their pages on the record.
func TestTheIndexOrdersTheDocs(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("docs/index.md", "# Here\n\nWhat this is.\n\n## Start here\n\n- [Zebra](zebra.md): first, though last by title.\n- [The promise](../published/promise.md)\n\n## Later\n\n- [Apple](apple.md#later) and [Zebra](zebra.md) again.\n\n```\n[not a link](mango.md)\n```\n")
	write("docs/zebra.md", "# Zebra\n\nGo to [apple](apple.md#two), the [promise](../published/promise.md), [away](https://example.com/x.md) or [nowhere](missing.md).\n\n## One\n\nText.\n\n### One and a half\n\nMore.\n")
	write("docs/apple.md", "# Apple\n\n## Two\n\nText.\n")
	write("docs/mango.md", "# Mango\n\nUnlinked.\n")
	write("docs/banana.md", "# Banana\n\nUnlinked too.\n")
	write("published/promise.md", "# The promise\n\nKept.\n")
	commit("2026-01-01T00:00:00Z", "docs")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	var order []string
	for _, g := range DocsInOrder(s) {
		order = append(order, g.Title)
	}
	if got, want := strings.Join(order, ", "), "Here, Zebra, The promise, Apple, Banana, Mango"; got != want {
		t.Errorf("order: %s\nwant: %s", got, want)
	}
	var groups []string
	for _, g := range s.DocsNav.Groups {
		groups = append(groups, g.Title)
	}
	if got, want := strings.Join(groups, "|"), "|Start here|Later|More"; got != want {
		t.Errorf("groups: %q, want %q", got, want)
	}
	var zebra *RepoGuide
	for _, g := range s.Guides {
		if g.File == "docs/zebra.md" {
			zebra = g
		}
	}
	page := GuidePage(s, zebra).HTML
	for _, w := range []string{
		`<a rel="prev" itemprop="prev" href="../../docs/index/">← Here</a>`,
		`<a rel="next" itemprop="next" href="../../published/promise/">The promise →</a>`,
		`<a itemprop="url" href="../../docs/zebra/" aria-current="page">`,
		`<h3 itemprop="title">Start here</h3>`,
		`href="../../docs/apple/#two"`,
		`href="../../published/promise/"`,
		`href="https://example.com/x.md"`,
		`href="missing.md"`,
		`<a itemprop="heading" href="#one">One</a>`,
		`<a itemprop="heading" href="#one-and-a-half">One and a half</a>`,
	} {
		if !strings.Contains(page, w) {
			t.Errorf("zebra's page should have %s", w)
		}
	}
	docs := GuidesPage(s).HTML
	if strings.Index(docs, ">Zebra<") > strings.Index(docs, ">Apple<") || strings.Index(docs, ">Apple<") > strings.Index(docs, ">Banana<") {
		t.Errorf("docs/ should list Zebra, Apple, Banana in the index's order")
	}
}
