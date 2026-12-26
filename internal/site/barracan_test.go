package site

import (
	"strings"
	"testing"
)

// barracan: a Decline with an Until is a deferral, and later entries anchored
// at it take it up, put it off again, or let it go; a plain Decline isn't one.
func TestDeferralsAreStreams(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	decline := func(title, until string) string {
		s := "## Decline: " + title + "\n\n**Because (t):** not yet.\n"
		if until != "" {
			s += "\n**Until:** " + until + "\n"
		}
		return s
	}
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n"+
		decline("Sorting, here", "someone asks for it,\nin so many words")+"\n"+
		decline("Tags, here", "a list is long enough")+"\n"+
		decline("Colours, here", "the theme settles")+"\n"+
		decline("A database, ever", ""))
	commit("2026-01-01T00:00:00Z", "one")
	write("plans/2026-01-02-two.md", "---\nbase: none\n---\n\n# Two\n\n"+
		"## Decision: Sorting\n- where: `plans/2026-01-01-one.md › Sorting, here`\n\n**Because (t):** asked.\n\n"+
		"## Decline: Tags, still\n- where: `plans/2026-01-01-one.md › Tags, here`\n\n**Because (t):** still short.\n\n**Until:** a list passes a hundred.\n\n"+
		"## Decline: Colours, for good\n- where: `plans/2026-01-01-one.md › Colours, here`\n\n**Because (t):** the theme settled without them.\n")
	commit("2026-01-02T00:00:00Z", "two")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	ds := Deferrals(s)
	got := map[string]string{}
	for _, d := range ds {
		got[d.First.Entry.Title] = d.State() + " | " + d.Until
	}
	want := map[string]string{
		"Sorting, here": "taken up | someone asks for it, in so many words",
		"Tags, here":    "standing | a list passes a hundred.",
		"Colours, here": "let go | the theme settles",
	}
	if len(got) != len(want) {
		t.Errorf("want 3 deferrals (a plain Decline isn't one), got %v", got)
	}
	for k, v := range want {
		if got[k] != v {
			t.Errorf("%s: got %q, want %q", k, got[k], v)
		}
	}
	if !ds[0].Standing() {
		t.Error("standing deferrals come first")
	}
	if StandingDeferrals(s) != 1 {
		t.Errorf("standing = %d, want 1", StandingDeferrals(s))
	}
	page := deferredPage(s).HTML
	for _, w := range []string{`itemprop="deferralStream"`, `<strong itemprop="state">standing</strong>`, `<span itemprop="kind">deferred again</span>`, `<span itemprop="kind">let go</span>`, `as “Tags, still”`} {
		if !strings.Contains(page, w) {
			t.Errorf("deferred/ lacks %s", w)
		}
	}
}
