package site

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// holland: adopt copies a published thing in from a commit, through the
// publisher's page; its line says where it came from; --check asks whether
// it moved on; the site lists the copy with our entries and views of it.
func TestHollandAdopts(t *testing.T) {
	sha1 := strings.Repeat("a", 40)
	sha2 := strings.Repeat("b", 40)
	current := sha1
	bytesAt := map[string]string{sha1: "# Intent\n\nAsk, and come back.\n\n1. Rule one.\n2. Rule four.\n", sha2: "# Intent\n\nAsk, and come back later.\n"}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.URL.Path == "/published/intent/":
			fmt.Fprintf(w, `<html><body><article itemscope itemprop="publishedPage"><a itemprop="source" href="/raw/%s/published/intent.md">src</a></article></body></html>`, current)
		case strings.HasPrefix(r.URL.Path, "/raw/"):
			sha := strings.Split(r.URL.Path, "/")[2]
			fmt.Fprint(w, bytesAt[sha])
		case r.URL.Path == "/plans/x/":
			fmt.Fprint(w, `<html><body>a plan</body></html>`)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()
	page := srv.URL + "/published/intent/"

	root, _, write, commit := tempRepo(t)
	write("README.md", "# R\n")
	commit("2026-01-01T00:00:00Z", "start")

	file, line, err := Adopt(root, page, "")
	if err != nil || file != filepath.Join("adopted", "intent.md") || line.From != page || CommitIn(line.At) != sha1 {
		t.Fatalf("adopt: %v %q %+v", err, file, line)
	}
	b, _ := os.ReadFile(filepath.Join(root, "adopted/intent.md"))
	if string(b) != bytesAt[sha1] {
		t.Errorf("the copy is the bytes at the commit: %q", b)
	}
	src, _ := os.ReadFile(filepath.Join(root, SourcesFile))
	if ls := ParseSources(string(src)); len(ls) != 1 || ls[0] != line {
		t.Errorf("its line: %q", src)
	}
	if _, _, err := Adopt(root, srv.URL+"/plans/x/", ""); err == nil || !strings.Contains(err.Error(), "isn't a published thing's page") {
		t.Errorf("a page that isn't published says so: %v", err)
	}
	if _, _, err := Adopt(root, page, "sources.md"); err == nil {
		t.Errorf("sources.md can't be a copy's name")
	}

	found, err := CheckAdopted(root)
	if err != nil || len(found) != 1 || !strings.HasPrefix(found[0].Said, "same, at `aaaaaaa`") {
		t.Errorf("same: %v %+v", err, found)
	}
	current = sha2
	found, _ = CheckAdopted(root)
	if !strings.HasPrefix(found[0].Said, "moved on, from `aaaaaaa` to `bbbbbbb`") {
		t.Errorf("moved on: %+v", found)
	}
	if b, _ := os.ReadFile(filepath.Join(root, "adopted/intent.md")); string(b) != bytesAt[sha1] {
		t.Errorf("--check writes nothing")
	}

	write("plans/2026-01-02-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: We adopt intent\n- where: `adopted/intent.md`\n\n**Because (t):** yes.\n\n## Decline: Rule four\n- where: `adopted/intent.md`\n- quote: `2. Rule four.`\n\n**Because (t):** not for us.\n")
	write("snapshots/intent.md", "# How we stand to intent\n\n**View (t):** we follow it, except rule four.\n\n- `adopted/intent.md`\n")
	commit("2026-01-02T00:00:00Z", "adopt")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Adopted) != 1 {
		t.Fatalf("one copy, and sources.md isn't one: %d", len(s.Adopted))
	}
	a := s.Adopted[0]
	if a.From != page || a.Commit != sha1 || len(a.RestsOn) != 2 || len(a.FacedBy) != 1 {
		t.Errorf("the copy: %+v rests on %d, faced by %d", a, len(a.RestsOn), len(a.FacedBy))
	}
	if ra := s.Plans[0].Doc.Entries[1].Resolved[0]; ra.Views[len(ra.Views)-1].Status != "found" {
		t.Errorf("a Decline at a clause in the copy resolves")
	}
	list := AdoptedListPage(s).HTML
	for _, want := range []string{`itemprop="adopted"`, `itemprop="from" href="` + page + `"`, `itemprop="commit" value="` + sha1 + `"`, `itemprop="source"`} {
		if !strings.Contains(list, want) {
			t.Errorf("the list lacks %s", want)
		}
	}
	pg := AdoptedPage(s, a).HTML
	for _, want := range []string{`itemprop="adoptedPage"`, `itemprop="facedBy"`, `we follow it, except rule four.`, `Rule four`} {
		if !strings.Contains(pg, want) {
			t.Errorf("the page lacks %s", want)
		}
	}
	if !strings.Contains(home(s).HTML, `1 copy</data>`) {
		t.Errorf("the home counts copies")
	}
}
