package site

import "testing"

// zanella: an index is kept by the code it was made from, so a commit that only
// adds plans reuses one; a change to the code, or to the indexer's version, makes
// a new one.

// versioned is fakeIndexer saying it's a version, counting the commits it ran on.
func versioned(version string, calls *[]string) Indexer {
	inner := fakeIndexer(calls)
	return func(repo *Repo, sha, scheme string, packages []string) (Found, error) {
		found, err := inner(repo, sha, scheme, packages)
		found.Version = version
		return found, err
	}
}

func storeAt(repo *Repo, cache, version string, calls *[]string) *Store {
	s := NewStore(repo, cache, versioned(version, calls))
	s.describe = func(string) (string, string) { return "fake", version }
	return s
}

func TestPlanCommitsReuseTheCodesIndex(t *testing.T) {
	// symbolRepo: the code's commit, then a plan's, then its as-built's; the
	// plan's anchor is read at all three.
	repo := symbolRepo(t)
	var calls []string
	symbolViews(t, repo, storeAt(repo, t.TempDir(), "1", &calls))
	if len(calls) != 1 {
		t.Fatalf("three commits with the same code were indexed %d times (%v), want once", len(calls), calls)
	}
}

func TestChangedCodeIsIndexedAgain(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("code.go", "package x\n\nfunc A() {}\n")
	base := commit("2026-01-01T00:00:00Z", "code")
	write("plans/2026-01-02-one.md", "---\nbase: "+base[:7]+"\n---\n\n# One\n\n## Decision: Keep A\n- where: `"+symbol+"`\n\n**Because (t):** yes.\n")
	commit("2026-01-02T00:00:00Z", "plan")
	write("code.go", "package x\n\n// A does nothing.\nfunc A() {}\n")
	commit("2026-01-03T00:00:00Z", "code again")
	repo := &Repo{Dir: root}
	var calls []string
	symbolViews(t, repo, storeAt(repo, t.TempDir(), "1", &calls))
	if len(calls) != 2 {
		t.Fatalf("two versions of the code were indexed %d times (%v), want twice", len(calls), calls)
	}
}

func TestAnotherIndexerVersionIndexesAgain(t *testing.T) {
	repo := symbolRepo(t)
	cache := t.TempDir()
	var first, second, third []string
	symbolViews(t, repo, storeAt(repo, cache, "1", &first))
	symbolViews(t, repo, storeAt(repo, cache, "1", &second))
	if len(second) != 0 {
		t.Fatalf("the same indexer ran again on a cached index: %v", second)
	}
	symbolViews(t, repo, storeAt(repo, cache, "2", &third))
	if len(third) != 1 {
		t.Fatalf("version 2 used version 1's index, or ran %d times (%v); want once", len(third), third)
	}
}
