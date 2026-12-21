package site

import (
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"testing"
)

// batik: indexes are facts about commits, stored apart from pages. Against a
// repository built here, with an indexer written here (doupioni), so the tests
// need nothing installed and committing an index touches nothing real.

const symbol = "fake gomod example.com/x . `code.go`/A()."
const pkgKey = "fake example.com/x"

// symbolRepo has code, a plan whose one entry anchors A at the code's commit,
// and the plan's as-built: an anchor with base, as-built head and generated views.
func symbolRepo(t *testing.T) *Repo {
	t.Helper()
	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n\nfunc A() {}\n")
	base := commit("2026-01-01T00:00:00Z", "code")
	write("plans/2026-01-02-one.md", "---\nbase: "+base[:7]+"\n---\n\n# One\n\n## Decision: Keep A\n- where: `"+symbol+"`\n\n**Because (t):** yes.\n")
	head := commit("2026-01-02T00:00:00Z", "plan")
	write("plans/2026-01-02-one.as-built.md", "---\nhead: "+head[:7]+"\n---\n\n# As built: one\n\nAs planned.\n")
	commit("2026-01-03T00:00:00Z", "as-built")
	return &Repo{Dir: root}
}

// fakeIndexer finds A wherever it's asked, and counts the commits it was run on.
func fakeIndexer(calls *[]string) Indexer {
	return func(repo *Repo, sha, scheme string, packages []string) (Found, error) {
		if calls != nil {
			*calls = append(*calls, sha[:7])
		}
		found := Found{Indexer: "fake", Version: "0", Scheme: scheme, Packages: map[string]map[string]Definition{}}
		for _, p := range packages {
			found.Packages[p] = map[string]Definition{WithoutVersion(symbol): {Symbol: WithoutVersion(symbol), File: "code.go", StartLine: 3, EndLine: 3}}
		}
		return found, nil
	}
}

var failing Indexer = func(*Repo, string, string, []string) (Found, error) {
	return Found{}, errors.New("fake is not installed")
}

func symbolViews(t *testing.T, repo *Repo, store *Store) []string {
	t.Helper()
	s, err := BuildSite(repo, "HEAD", store)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range s.Plans {
		if p.Name != "one" {
			continue
		}
		var out []string
		for _, v := range p.Doc.Entries[0].Resolved[0].Views {
			out = append(out, v.Role+" "+v.Status)
		}
		return out
	}
	t.Fatal("no plan one")
	return nil
}

func TestSecondBuildReadsTheCache(t *testing.T) {
	repo := symbolRepo(t)
	cache := t.TempDir()
	var first, second []string
	views := symbolViews(t, repo, NewStore(repo, cache, fakeIndexer(&first)))
	if len(first) == 0 {
		t.Fatal("the first build indexed nothing")
	}
	if got := symbolViews(t, repo, NewStore(repo, cache, fakeIndexer(&second))); !reflect.DeepEqual(got, views) || len(second) != 0 {
		t.Errorf("second build: %v, indexed %v", got, second)
	}
}

func TestIndexCommitsWhatPlansNeed(t *testing.T) {
	repo := symbolRepo(t)
	store := NewStore(repo, t.TempDir(), fakeIndexer(nil))
	views := symbolViews(t, repo, store)
	if views[0] != "base no-quote" { // A found, with no quote to search for
		t.Fatalf("views = %v", views)
	}
	base := store.AskedSHAs[0]
	path := store.Commit(base, pkgKey)
	if path != filepath.Join(repo.Dir, ".phoropter/index", base, "example.com+x.json") {
		t.Fatalf("path = %s", path)
	}
	if store.Commit(base, pkgKey) != "" {
		t.Error("already committed")
	}
	b, _ := os.ReadFile(path)
	text := string(b)
	if strings.Contains(text, base) || !strings.HasPrefix(text, "{\n \"indexer\": ") || !strings.Contains(text, "\"scheme\": \"fake\"") {
		t.Errorf("stored file:\n%.300s", text)
	}
	// Everything the anchors asked for committed, a fresh cache, and an
	// indexer that would fail: the build reads the store alone.
	for _, sha := range store.AskedSHAs {
		var keys []string
		for k := range store.Asked[sha] {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			store.Commit(sha, k)
		}
	}
	if got := symbolViews(t, repo, NewStore(repo, t.TempDir(), failing)); !reflect.DeepEqual(got, views) {
		t.Errorf("from the store alone: %v, want %v", got, views)
	}
}

func TestFailingIndexerIsNoIndex(t *testing.T) {
	repo := symbolRepo(t)
	if got := symbolViews(t, repo, NewStore(repo, t.TempDir(), failing)); !reflect.DeepEqual(got, []string{"base no-index", "as-built head no-index", "generated no-index"}) {
		t.Errorf("views = %v", got)
	}
}

// habutai: an index that couldn't be built is a failure with its reason, not
// "only in this machine's cache"; one that was built is cached until committed.
func TestUncommittedSplitsCachedFromFailed(t *testing.T) {
	repo := &Repo{Dir: t.TempDir()}
	indexer := func(_ *Repo, _, scheme string, packages []string) (Found, error) {
		if scheme == "missing" {
			return Found{}, errors.New("no indexer for missing here\nmore detail")
		}
		found := Found{Indexer: "fake", Version: "0", Scheme: scheme, Packages: map[string]map[string]Definition{}}
		for _, p := range packages {
			if p != "absent" {
				found.Packages[p] = map[string]Definition{scheme + " " + p + " x#": {File: "x.go", StartLine: 1, EndLine: 2}}
			}
		}
		return found, nil
	}
	store := NewStore(repo, t.TempDir(), indexer)
	sha := strings.Repeat("a", 40)
	other := strings.Repeat("b", 40)
	store.Lookup(sha, map[string]bool{"fake good": true, "fake absent": true, "missing p": true, "missing q": true})
	store.Lookup(other, map[string]bool{"fake good": true})

	cached, failed := store.Uncommitted(map[string]bool{sha: true})
	if !reflect.DeepEqual(cached, [][2]string{{sha, "fake good"}}) {
		t.Errorf("cached = %v", cached)
	}
	want := []Failure{
		{sha, "fake absent", "fake found no package absent"},
		{sha, "missing p", "no indexer for missing here"},
		{sha, "missing q", "no indexer for missing here"},
	}
	if !reflect.DeepEqual(failed, want) {
		t.Errorf("failed = %v", failed)
	}
	if store.Commit(sha, "fake good") == "" {
		t.Fatal("the cached index wasn't committed")
	}
	if cached, _ := store.Uncommitted(map[string]bool{sha: true}); len(cached) != 0 {
		t.Errorf("committed, still cached: %v", cached)
	}
}

// jacquard: a store that built an older HEAD doesn't carry what that build
// asked for into the next. Built here at habutai's as-built, which indexes
// itself for its file pages, then at ikat's plan, whose base that commit is
// and which anchors no symbols.
func TestARebuildCountsOnlyWhatItAsked(t *testing.T) {
	repo := &Repo{Dir: "../.."}
	if repo.Resolve("ceb0605") == "" {
		t.Skip("no ceb0605 in this clone")
	}
	broken := func(*Repo, string, string, []string) (Found, error) {
		return Found{}, errors.New("no indexer here")
	}
	store := NewStore(repo, t.TempDir(), broken)
	if _, err := BuildSite(repo, "81501be", store); err != nil {
		t.Fatal(err)
	}
	s, err := BuildSite(repo, "ceb0605", store)
	if err != nil {
		t.Fatal(err)
	}
	plans := map[string]bool{}
	for _, p := range s.Plans {
		if p.Before != nil {
			plans[p.Before.SHA] = true
		}
	}
	old := repo.Resolve("81501be")
	if !plans[old] {
		t.Fatal("81501be isn't a plan's base at ceb0605")
	}
	cached, failed := store.Uncommitted(map[string]bool{old: true})
	if len(cached)+len(failed) != 0 {
		t.Errorf("81501be, asked for only as an earlier HEAD: cached %v, failed %v", cached, failed)
	}
}
