package site

import (
	"strings"
	"testing"
)

// chenille: the header links the views, and the repository when origin is a
// web address, never with credentials.
func TestWebURLFromOrigin(t *testing.T) {
	for remote, want := range map[string]string{
		"https://github.com/hypertheory-labs/phoropter.git": "https://github.com/hypertheory-labs/phoropter",
		"https://user:token@git.example.dev/norn/docs.git":  "https://git.example.dev/norn/docs",
		"git@github.com:hypertheory-labs/phoropter.git":     "https://github.com/hypertheory-labs/phoropter",
		"ssh://git@git.example.dev:2222/norn/docs.git":      "https://git.example.dev/norn/docs",
		"https://git.example.dev:3000/norn/docs":            "https://git.example.dev:3000/norn/docs",
		"/home/someone/repos/thing.git":                     "",
		"../mock-control":                                   "",
		"":                                                  "",
	} {
		if got := webURL(remote); got != want {
			t.Errorf("webURL(%q) = %q, want %q", remote, got, want)
		}
	}
}

func TestHeaderLinksViewsAndRepository(t *testing.T) {
	s := &Site{RepoName: "r", RepoURL: "https://example.dev/r", Generated: Commit{SHA: strings.Repeat("a", 40), Short: "aaaaaaa"}}
	page := layout(s, "plans/x/", "x", "", "").HTML
	for _, want := range []string{`<a rel="views" class="views-link" href="../../snapshots/">views</a>`, `<a rel="repository" href="https://example.dev/r">repository</a>`} {
		if !strings.Contains(page, want) {
			t.Errorf("header lacks %s", want)
		}
	}
	s.RepoURL = ""
	if strings.Contains(layout(s, "", "r", "", "").HTML, `rel="repository"`) {
		t.Error("a repository link with no origin")
	}
}
