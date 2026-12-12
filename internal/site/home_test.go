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
		`<span itemprop="title">Topic</span></a> <span class="meta">at <code itemprop="at">` + first[:7] + `</code>; <a href="snapshots/topic/#since"><data itemprop="sinceCount" value="1">1 entry</data> added since</a> touches it</span>: <span itemprop="snapshotView">A stays.</span>`,
		`<a rel="index" itemprop="url" href="plans/"><span itemprop="title">plans</span></a>: Every plan, oldest first, in the order they were added <span class="meta">(<data itemprop="count" value="2">2 plans</data>)</span>`,
		`<data itemprop="count" value="1">1 snapshot</data>`,
		NowMarker, LensesListMarker,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("the built home page lacks %s", want)
		}
	}
	if strings.Contains(page, "Not this one") || strings.Contains(page, "<h2>Now</h2>") {
		t.Errorf("built: only the first paragraph, and no Now")
	}

	h := &handler{repoDir: root}
	repo := &Repo{Dir: root}
	h.site, _ = BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if got := h.withNow(page); !strings.Contains(got, "Nothing open: no draft") || !strings.Contains(got, `<data itemprop="count" value="0">0 lenses</data>`) {
		t.Errorf("served with nothing in drafts/:\n%s", got)
	}
	write("drafts/plan.draft.md", "---\nbase: none\n---\n\n# Next thing\n")
	write("drafts/lenses/watch.md", "# Watching A\n\n- `plans/2026-01-01-one.md`\n")
	got := h.withNow(page)
	for _, want := range []string{
		`<li>The draft: <a rel="draft" href="draft/">Next thing</a></li>`,
		`<a itemprop="url" href="lenses/watch/"><span itemprop="title">Watching A</span></a> <span class="meta"><span itemprop="itemCount">1</span> items</span>`,
		`<data itemprop="count" value="1">1 lens</data>`,
	} {
		if !strings.Contains(got, want) {
			t.Errorf("served Now lacks %s\n%s", want, got)
		}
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
