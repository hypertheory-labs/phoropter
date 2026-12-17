package site

import (
	"strings"
	"testing"
)

// tricotine: an entry or a plan in a view's evidence shows where it's
// anchored now, so a topic leads through its decisions to its files.
func TestAViewReachesItsFiles(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("auth.go", "package x\n\nfunc SignIn() {}\n\nfunc Roles() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n"+
		"## Decision: Sign in here\n- where: `auth.go`\n- quote: `func Roles() {}`\n- where: `plans/2026-01-01-two.md › Keep it`\n\n**Because (t):** yes.\n\n"+
		"## Decision: Roles too\n- where: `auth.go`\n\n**Because (t):** yes.\n")
	write("plans/2026-01-01-two.md", "---\nbase: none\n---\n\n# Two\n\n## Decision: Keep it\n\n**Because (t):** yes.\n")
	first := commit("2026-01-01T00:00:00Z", "plans")
	write("snapshots/auth.md", "---\nat: "+first[:7]+"\n---\n\n# Auth\n\n**View (t):** auth is in one place.\n\n"+
		"- `plans/2026-01-01-one.md › Sign in here`\n- `plans/2026-01-01-one.md`\n")
	commit("2026-01-02T00:00:00Z", "view")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	page := SnapshotPage(s, s.Snapshots[0]).HTML
	ev := strings.Split(page, `itemprop="evidence"`)
	if len(ev) != 3 {
		t.Fatalf("want two evidence items, got %d", len(ev)-1)
	}
	entry, plan := ev[1], ev[2]
	for _, want := range []string{
		`<a rel="anchored-at" itemprop="reaches" href="../../files/auth.go/"><code>auth.go</code></a> <span class="meta">line 5</span>`,
		`itemprop="reaches" href="../../plans/two/#keep-it">Decision: Keep it</a>`,
	} {
		if !strings.Contains(entry, want) {
			t.Errorf("the entry's leaves lack %s:\n%s", want, entry)
		}
	}
	if l := leafHTML("", &ResolvedAnchor{Target: Target{Kind: TSymbol}, Place: &Place{Href: "symbols/x/", Label: "X"}, Views: []*View{{Status: "no-index"}}}); !strings.Contains(l, "not indexed here") {
		t.Errorf("a symbol with no index isn't gone, it's unknown: %s", l)
	}
	if !strings.Contains(plan, `<code>auth.go</code></a> <span class="meta">2 entries</span>`) || strings.Count(plan, `itemprop="reaches"`) != 1 {
		t.Errorf("the plan's leaves are each place once, with a count:\n%s", plan)
	}
}
