package site

import (
	"strings"
	"testing"
)

// An anchor's text becomes a page's address only when every system can
// write it (dupioni, from the trial's `*.lens files in the workspace`).
func TestPathSafe(t *testing.T) {
	for p, want := range map[string]bool{
		"src/main.ts": true, "plans/2026-11-19-dupioni.md": true, ".github/workflows/ci.yml": true,
		"*.lens files in the workspace": false, "a/../b": false, "/etc/passwd": false, `src\main.ts`: false,
		"docs/aux.md": false, "notes./x": false, "a:b": false, "List<T>": false, "": false,
	} {
		if got := pathSafe(p); got != want {
			t.Errorf("pathSafe(%q) = %v, want %v", p, got, want)
		}
	}
}

// ikat: every page's header says, in words, that a markdown copy has lost its
// data, and links the profile relative to the page.
func TestEveryPageSaysToFetchTheHTML(t *testing.T) {
	s := &Site{RepoName: "r", Generated: Commit{SHA: strings.Repeat("a", 40), Short: "aaaaaaa"}}
	for _, here := range []string{"", "plans/x/", "files/a/b.go/"} {
		page := layout(s, here, "T", "<p>body</p>", "").HTML
		header := page[strings.Index(page, "<header"):strings.Index(page, "</header>")]
		if !strings.Contains(header, "Reading this as markdown?") || !strings.Contains(header, `href="`+Rel(here, "profile/")+`">profile</a> says what they mean`) {
			t.Errorf("%q header:\n%s", here, header)
		}
	}
}
