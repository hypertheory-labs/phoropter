package site

import (
	"strings"
	"testing"
)

// chintz: the home page is a front door. The project's own words first, then
// the views with what's landed since, and every list with its count. What's
// only in drafts/ is only on the served page.
func TestHomeIsAFrontDoor(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("README.md", "# x\n\n[![build](https://ci/badge.svg)](https://ci)\n\nNever this.\n")
	write("code.go", "package x\n\nfunc A() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	write("snapshots/topic.md", "---\nat: "+first[:7]+"\n---\n\n# Topic\n\n**View (t):** A stays. More.\n\n- `code.go`\n    quote: `func A() {}`\n")
	commit("2026-01-02T00:00:00Z", "take")
	write("plans/2026-02-01-two.md", "---\nbase: none\n---\n\n# Two\n\n## Decision: Still A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	commit("2026-02-01T00:00:00Z", "two")

	build := func() string {
		repo := &Repo{Dir: root}
		s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
		if err != nil {
			t.Fatal(err)
		}
		return home(s).HTML
	}
	if page := build(); strings.Contains(page, `class="readme"`) || strings.Contains(page, "Never this") {
		t.Errorf("a README that opens with a badge gives nothing:\n%s", page)
	}

	write("README.md", "# x\n\nDoes **x**, as [the guide](guide.md) says, and [more](https://x.dev).\nStill the first paragraph.\n\nNot this one.\n")
	commit("2026-02-02T00:00:00Z", "readme")
	page := build()
	for _, want := range []string{
		`<blockquote class="readme"><p>Does <strong>x</strong>, as the guide says, and <a href="https://x.dev">more</a>. Still the first paragraph.</p></blockquote>`,
		`<a rel="index" itemprop="url" href="plans/" title="Every plan, oldest first, in the order they were added"><span itemprop="title">plans</span></a> <span class="meta">(<data itemprop="count" value="2">2 plans</data>)</span>`,
		`<data itemprop="count" value="1">1 view</data>`,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("the built home page lacks %s", want)
		}
	}
	// sharkskin: how far behind a view is moved from the home to the views list.
	repo := &Repo{Dir: root}
	built, _ := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if list := SnapshotsPage(built).HTML; !strings.Contains(list, `<span itemprop="title">Topic</span></a> <span class="meta">at <code itemprop="at">`+first[:7]+`</code>; <a href="../snapshots/topic/#since"><data itemprop="sinceCount" value="1">1 entry</data> added since</a> touches it</span>: <span itemprop="snapshotView">A stays.</span>`) {
		t.Errorf("the views list should say how far behind each view is:\n%s", list)
	}
	if strings.Contains(page, "<h2>Views</h2>") {
		t.Errorf("the views leave the home's top (sharkskin)")
	}
	if strings.Contains(page, "Not this one") || strings.Contains(page, "<h2>Now</h2>") {
		t.Errorf("built: only the first paragraph, and no Now")
	}

	// barathea: served, the home has no Now and no lenses, whatever is in
	// drafts/; only the draft's link, in the header.
	h := &handler{repoDir: root}
	h.site, _ = BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	write("drafts/plan.draft.md", "---\nbase: none\n---\n\n# Next thing\n")
	write("drafts/lenses/watch.md", "# Watching A\n\n- `plans/2026-01-01-one.md`\n")
	got := h.withDraftLink(page, "")
	if strings.Contains(got, "<h2>Now</h2>") || strings.Contains(got, "lenses") || !strings.Contains(got, `<a rel="draft" href="draft/">draft</a>`) {
		t.Errorf("served home:\n%s", got)
	}
}

// calico: recent is the latest day with a plan and any day within a week of
// it, newest first.
func TestRecentPlansAreAWeekOfTheLatestDay(t *testing.T) {
	s := &Site{}
	for _, d := range []string{"2026-10-01", "2026-11-12", "2026-11-13", "2026-11-20", "2026-11-20"} {
		s.Plans = append(s.Plans, &Plan{Date: d, Name: d})
	}
	s.Plans[4].Name = "later"
	var got []string
	for _, p := range recentPlans(s) {
		got = append(got, p.Name)
	}
	if strings.Join(got, " ") != "later 2026-11-20 2026-11-13" {
		t.Errorf("recent = %v", got)
	}
}

// sharkskin: docs/index.md, when there is one, opens the home, up to its
// first ## heading; then the docs, phoropter's own two last.
func TestHomeOpensWithDocsIndex(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("README.md", "# x\n\nThe README's opening.\n")
	write("code.go", "package x\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep\n- where: `code.go`\n\n**Because (t):** yes.\n")
	write("docs/index.md", "# Welcome to x\n\nX approves software.\n\n## The long part\n\nNever on the home.\n")
	write("docs/deploy.md", "# How do we deploy?\n\nWith one command. Then wait.\n")
	commit("2026-01-01T00:00:00Z", "one")
	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	page := home(s).HTML
	for _, want := range []string{
		`<blockquote class="readme"><p>X approves software.</p>`,
		`From <a href="docs/index/"><code>docs/index.md</code></a>. <a href="docs/index/">Read the rest</a>.`,
		`<span itemprop="title">How do we deploy?</span></a>: <span itemprop="opening">With one command.</span>`,
		`<a rel="about" itemprop="url" href="about/"><span itemprop="title">What phoropter is</span>`,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("the home lacks %s:\n%s", want, page)
		}
	}
	for _, not := range []string{"The README's opening", "Never on the home", `<span itemprop="title">Welcome to x</span>`} {
		if strings.Contains(page, not) {
			t.Errorf("the home shouldn't have %q", not)
		}
	}
	if i, j := strings.Index(page, "How do we deploy?"), strings.Index(page, "What phoropter is"); i > j {
		t.Errorf("the repository's docs come before phoropter's own")
	}
}
