package site

import "testing"

// aerophane: the reader's home draws the index when there is one, then every doc in the nav's order,
// then phoropter's guide and "What phoropter is", each once.
func TestReaderPagesAreTheDocsHomeFirst(t *testing.T) {
	index := &RepoGuide{File: DocIndexFile, Href: "docs/index/", Title: "Here"}
	a := &RepoGuide{File: "docs/a.md", Href: "docs/a/", Title: "A"}
	guide := &RepoGuide{File: "(phoropter)/guide.md", Href: "guide/", Title: "Working with plans"}
	s := &Site{Guides: []*RepoGuide{index, a}, DocsNav: &DocsNav{Order: []*RepoGuide{index, a, guide}}}
	got := ReaderPages(s)
	want := []ReaderPage{
		{"", "docs/index/", "Here"},
		{"docs/index/", "docs/index/", "Here"},
		{"docs/a/", "docs/a/", "A"},
		{"guide/", "guide/", "Working with plans"},
		{"docs/", "docs/", "Docs"},
		{"about/", "about/", "What phoropter is"},
	}
	if len(got) != len(want) {
		t.Fatalf("got %v", got)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Errorf("%d: got %v, want %v", i, got[i], want[i])
		}
	}
	// Without an index, home is the docs' list.
	if home := ReaderPages(&Site{Guides: []*RepoGuide{a}})[0]; home.Record != "docs/" {
		t.Errorf("without an index, home draws %s", home.Record)
	}
}
