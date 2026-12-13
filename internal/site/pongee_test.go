package site

import (
	"strings"
	"testing"
)

// pongee: a front door that ends with a colon takes what follows; a prose lens
// says "notes only"; each piece of evidence has an id; the header links
// guides/ only when there are guides.
func TestPongeesSmallThings(t *testing.T) {
	root, _, write, commit := tempRepo(t)
	write("README.md", "# x\n\nA small app, and an idea:\n\n**Ask, don't command.** That's it.\n\nNot this.\n")
	write("code.go", "package x\n\nfunc A() {}\n")
	write("plans/2026-01-01-one.md", "---\nbase: none\n---\n\n# One\n\n## Decision: Keep A\n- where: `code.go`\n- quote: `func A() {}`\n\n**Because (t):** yes.\n")
	first := commit("2026-01-01T00:00:00Z", "one")
	write("snapshots/topic.md", "---\nat: "+first[:7]+"\n---\n\n# Topic\n\n**View (t):** A stays.\n\n- `code.go`\n    quote: `func A() {}`\n- `plans/2026-01-01-one.md`\n")
	commit("2026-01-02T00:00:00Z", "take")

	build := func() *Site {
		repo := &Repo{Dir: root}
		s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
		if err != nil {
			t.Fatal(err)
		}
		return s
	}
	s := build()
	page := home(s).HTML
	if !strings.Contains(page, `<blockquote class="readme"><p>A small app, and an idea:</p><p><strong>Ask, don’t command.</strong> That’s it.</p></blockquote>`) && !strings.Contains(page, `<blockquote class="readme"><p>A small app, and an idea:</p><p><strong>Ask, don't command.</strong> That's it.</p></blockquote>`) {
		t.Errorf("the front door should carry on past the colon, and stop after:\n%s", page)
	}
	if strings.Contains(page, "Not this") || !strings.Contains(page, "its opening.") {
		t.Errorf("one paragraph past the colon, and it says so")
	}
	if !strings.Contains(page, `<nav aria-label="Everything, listed">`) {
		t.Errorf("Everything, listed should be a landmark")
	}
	if strings.Contains(page, "guides-link") {
		t.Errorf("no guides of its own, so no header link")
	}
	sp := SnapshotPage(s, s.Snapshots[0]).HTML
	for _, want := range []string{`id="evidence-1"`, `id="evidence-2"`} {
		if !strings.Contains(sp, want) {
			t.Errorf("snapshot page lacks %s", want)
		}
	}

	write("guides/a.md", "# A\n\nHow we keep A.\n")
	commit("2026-01-03T00:00:00Z", "guide")
	s = build()
	if !strings.Contains(home(s).HTML, `<a class="guides-link" href="guides/">guides</a>`) {
		t.Errorf("with a guide, the header links guides/")
	}

	h := &handler{repoDir: root, site: s}
	served := h.withDraftLink(home(s).HTML, "")
	if !strings.Contains(served, `<header class="provenance local" itemscope>`) || !strings.Contains(served, `itemprop="served">local</span>`) {
		t.Errorf("a served page says it's local")
	}
	if strings.Contains(home(s).HTML, "local-badge") {
		t.Errorf("a built page never says local")
	}

	if got := lensCount(ParseLens("# Magnets\n\nWatching, not doing.\n")); !strings.Contains(got, "notes only") || !strings.Contains(got, `itemprop="itemCount" value="0"`) {
		t.Errorf("a prose lens: %s", got)
	}
	if got := lensCount(ParseLens("# L\n\n- `plans/x.md`\n")); !strings.Contains(got, ">1</span> item") {
		t.Errorf("one item: %s", got)
	}
}
