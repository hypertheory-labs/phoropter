package site

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// kersey: two plans with one name each get a page; the first keeps the name's
// address, each links to the other, and check says the name is taken.
func TestTwoPlansWithOneName(t *testing.T) {
	root := t.TempDir()
	when := "2026-01-01T00:00:00Z"
	git := func(args ...string) {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	plan := func(title string) string { return "---\nbase: none\n---\n\n# " + title + "\n" }
	git("init", "-q")
	// The later date is committed first: order is by the commit that added a
	// plan, so it keeps the name.
	write("plans/2026-02-01-alpha.md", plan("Second by date"))
	write("plans/2026-02-01-alpha.as-built.md", "---\nhead: none\n---\n\n# As built\n")
	git("add", ".")
	git("commit", "-q", "-m", "one")
	when = "2026-03-01T00:00:00Z"
	write("plans/2026-01-01-alpha.md", plan("First by date"))
	write("plans/2026-03-01-beta.md", plan("Beta"))
	git("add", ".")
	git("commit", "-q", "-m", "two")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	href := map[string]string{}
	shares := map[string]int{}
	for _, p := range s.Plans {
		href[p.File] = p.Href
		shares[p.File] = len(p.SharesName)
		if p.AsBuilt != nil && p.AsBuilt.Href != p.Href+"as-built/" {
			t.Errorf("as-built href %s under %s", p.AsBuilt.Href, p.Href)
		}
	}
	want := map[string]string{
		"plans/2026-02-01-alpha.md": "plans/alpha/",
		"plans/2026-01-01-alpha.md": "plans/2026-01-01-alpha/",
		"plans/2026-03-01-beta.md":  "plans/beta/",
	}
	for f, h := range want {
		if href[f] != h {
			t.Errorf("%s: href %q, want %q", f, href[f], h)
		}
	}
	if shares["plans/2026-02-01-alpha.md"] != 1 || shares["plans/2026-01-01-alpha.md"] != 1 || shares["plans/2026-03-01-beta.md"] != 0 {
		t.Errorf("shares: %v", shares)
	}

	if got := nameTaken(s, "plans/2026-01-01-alpha.md"); !strings.Contains(got, "Its page is plans/2026-01-01-alpha/, since the first") {
		t.Errorf("later: %s", got)
	}
	if got := nameTaken(s, "plans/2026-02-01-alpha.md"); !strings.Contains(got, "since it came first") {
		t.Errorf("first: %s", got)
	}
	if got := nameTaken(s, "plans/2026-04-01-beta.md"); !strings.Contains(got, "choose another before committing") {
		t.Errorf("uncommitted: %s", got)
	}
	if got := nameTaken(s, "plans/2026-04-01-gamma.md"); got != "" {
		t.Errorf("a new name: %s", got)
	}
}

// lisle: a later plan's guess, anchored at an earlier guess, passes its
// answers back, through a chain, in the order the plans were added.
func TestARestatedGuessAnswersTheOriginal(t *testing.T) {
	root := t.TempDir()
	when := "2026-01-01T00:00:00Z"
	git := func(args ...string) {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	commit := func(at string) {
		when = at
		git("add", ".")
		git("commit", "-q", "-m", at)
	}
	guess := func(title, where string) string {
		g := "## Guess: " + title + "\n"
		if where != "" {
			g += "- where: `" + where + "`\n"
		}
		return g + "\n**Disproved if:** x.\n"
	}
	git("init", "-q")
	write("plans/2026-01-01-alpha.md", "---\nbase: none\n---\n\n# Alpha\n\n"+guess("It works", "")+"\n"+guess("Still open", ""))
	commit("2026-01-01T00:00:00Z")
	write("plans/2026-01-02-beta.md", "---\nbase: none\n---\n\n# Beta\n\n"+guess("Does it work", "plans/2026-01-01-alpha.md › It works"))
	write("plans/2026-01-02-beta.as-built.md", "---\nhead: none\n---\n\n# As built\n\n## Answered: Does it work\n**Answer (t):** not tested.\n")
	commit("2026-01-02T00:00:00Z")
	write("plans/2026-01-03-gamma.md", "---\nbase: none\n---\n\n# Gamma\n\n"+guess("Does it really work", "plans/2026-01-02-beta.md › Does it work"))
	write("plans/2026-01-03-gamma.as-built.md", "---\nhead: none\n---\n\n# As built\n\n## Answered: Does it really work\n**Answer (t):** held, on one run.\n")
	commit("2026-01-03T00:00:00Z")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	entry := func(plan, title string) *ResolvedEntry {
		for _, p := range s.Plans {
			for _, e := range p.Doc.Entries {
				if p.Name == plan && e.Title == title {
					return e
				}
			}
		}
		t.Fatalf("no %s › %s", plan, title)
		return nil
	}
	original := entry("alpha", "It works")
	var from []string
	for _, a := range original.AnsweredBy {
		from = append(from, a.Plan.Name+" "+a.Entry.Verdict)
	}
	if strings.Join(from, ", ") != "beta not tested, gamma held" {
		t.Errorf("alpha's answers: %v", from)
	}
	if openGuess(original) || !openGuess(entry("alpha", "Still open")) {
		t.Error("open guesses are wrong")
	}
	if got := pairHTML("plans/alpha/", original); !strings.Contains(got, ">gamma’s as-built</a>") {
		t.Errorf("alpha's page: %s", got)
	}
	if got := pairHTML("plans/gamma/", entry("gamma", "Does it really work")); !strings.Contains(got, ">the as-built</a>") {
		t.Errorf("gamma's page: %s", got)
	}
}

// moire: a guess anchored at two earlier guesses joins both streams, and
// isn't a stream of its own; the home page lists each open stream once.
func TestStreamsJoinAndListOnce(t *testing.T) {
	root := t.TempDir()
	when := ""
	git := func(args ...string) {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_COMMITTER_DATE="+when, "GIT_AUTHOR_DATE="+when)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	commit := func(at string) {
		when = at
		git("add", ".")
		git("commit", "-q", "-m", at)
	}
	plan := func(title, body string) string { return "---\nbase: none\n---\n\n# " + title + "\n\n" + body }
	git("init", "-q")
	write("plans/2026-01-01-alpha.md", plan("Alpha", "## Guess: A\n\n**Disproved if:** x.\n"))
	commit("2026-01-01T00:00:00Z")
	write("plans/2026-01-02-beta.md", plan("Beta", "## Guess: B\n\n**Disproved if:** x.\n\n## Guess: C\n\n**Disproved if:** x.\n"))
	commit("2026-01-02T00:00:00Z")
	write("plans/2026-01-03-gamma.md", plan("Gamma", "## Guess: A and B are one\n- where: `plans/2026-01-01-alpha.md › A`\n- where: `plans/2026-01-02-beta.md › B`\n\n**Disproved if:** x.\n\n## Guess: C again\n- where: `plans/2026-01-02-beta.md › C`\n\n**Disproved if:** x.\n"))
	write("plans/2026-01-03-gamma.as-built.md", "---\nhead: none\n---\n\n# As built\n\n## Answered: A and B are one\n**Answer (t):** held.\n\n## Answered: C again\n**Answer (t):** not tested.\n")
	commit("2026-01-03T00:00:00Z")

	repo := &Repo{Dir: root}
	s, err := BuildSite(repo, "HEAD", NewStore(repo, t.TempDir(), nil))
	if err != nil {
		t.Fatal(err)
	}
	var got []string
	for _, st := range Streams(s) {
		line := st.First.Entry.Title + " (" + st.Verdict + "):"
		for _, ev := range st.Events {
			line += " " + ev.Kind + " " + ev.Ref.Plan.Name
			for _, j := range ev.Joins {
				line += " +" + j.Entry.Title
			}
		}
		got = append(got, line)
	}
	want := []string{
		"B (held): guessed beta restated gamma +A answered gamma",
		"C (not tested): guessed beta restated gamma answered gamma",
		"A (held): guessed alpha restated gamma +B answered gamma",
	}
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Errorf("streams:\n%s\nwant:\n%s", strings.Join(got, "\n"), strings.Join(want, "\n"))
	}
	// sharkskin: the home no longer lists open guesses; guesses/ does, and
	// the home links it.
	if homePage := home(s).HTML; strings.Contains(homePage, `itemprop="openGuess"`) || !strings.Contains(homePage, `href="guesses/"`) {
		t.Errorf("the home should link guesses/, not list them:\n%s", homePage)
	}
	if gp := guessesPage(s).HTML; strings.Count(gp, `itemprop="openGuess"`) != 1 || !strings.Contains(gp, `#c"`) {
		t.Errorf("guesses/ should list C's open stream once:\n%s", gp)
	}
	page := guessesPage(s).HTML
	if strings.Count(page, `itemprop="guessStream"`) != 3 || !strings.Contains(page, "; it also restates ") {
		t.Errorf("guesses page:\n%s", page)
	}
}
