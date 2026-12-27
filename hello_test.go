package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// vicuna: hello says how we work here (the view), how you work (the person's
// own file), and what's come due: a guess past its week since the last round,
// a housekeeping round, a commit with no plan, and a draft.
func TestHelloSaysHowWeWorkHowYouWorkAndWhatsDue(t *testing.T) {
	dir := t.TempDir()
	git := func(date string, args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", dir, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		cmd.Env = append(os.Environ(), "GIT_AUTHOR_DATE="+date, "GIT_COMMITTER_DATE="+date)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatal(string(out))
		}
		return strings.TrimSpace(string(out))
	}
	write := func(rel, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(dir, rel)), 0o755)
		os.WriteFile(filepath.Join(dir, rel), []byte(text), 0o644)
	}
	git("2026-01-01T12:00:00Z", "init", "-q")
	write("src.txt", "one\n")
	write("plans/2026-01-01-alpha.md", "---\nbase: HEAD\n---\n\n# How we work here\n\n## Decision: Plans first\n- where: `src.txt`\n\n**Because (t):** a test.\n\n## Guess: Silence means proceed works for us\n**Disproved if:** it doesn't.\n")
	git("2026-01-01T12:00:00Z", "add", ".")
	git("2026-01-01T12:00:00Z", "commit", "-q", "-m", "alpha\n\nPlan: plans/2026-01-01-alpha.md")
	first := git("2026-01-01T12:00:00Z", "rev-parse", "HEAD")
	view := func(title, says string) string {
		return "---\nat: " + first + "\n---\n\n# " + title + "\n\n**View (t, from the first plan):** " + says + "\n\n- `plans/2026-01-01-alpha.md`\n"
	}
	write("snapshots/how-we-work.md", view("How we work here", "plans come first, and silence means proceed."))
	write("snapshots/housekeeping.md", view("Housekeeping", "nothing's been cleaned up yet."))
	write("docs/deploy.md", "# How do we deploy?\n\nWith one command. Then wait.\n")
	git("2026-01-02T12:00:00Z", "add", ".")
	git("2026-01-02T12:00:00Z", "commit", "-q", "-m", "views\n\nPlan: plans/2026-01-01-alpha.md")
	write("src.txt", "two\n")
	git("2026-01-03T12:00:00Z", "commit", "-qam", "a quick fix")
	// A change nothing is anchored in is nobody's business (kasha).
	write("theseus.css", "a { color: red }\n")
	git("2026-01-03T13:00:00Z", "add", "theseus.css")
	git("2026-01-03T13:00:00Z", "commit", "-qm", "a tweak")
	// A view edited after its take, and one with edits not yet committed.
	write("snapshots/housekeeping.md", view("Housekeeping", "nothing's been cleaned up yet, and a person added this."))
	git("2026-01-03T14:00:00Z", "commit", "-qam", "a person's sentence")
	write("snapshots/how-we-work.md", view("How we work here", "plans come first, and silence means proceed.")+"\nAn edit in progress.\n")
	write("drafts/plan.draft.md", "---\nbase: HEAD\n---\n\n# Next\n")

	config := t.TempDir()
	os.MkdirAll(filepath.Join(config, "phoropter"), 0o755)
	os.WriteFile(filepath.Join(config, "phoropter", "how-i-work.md"), []byte("Recommend one thing and do it.\n"), 0o644)

	cmd := exec.Command(build(t), "hello")
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "XDG_CONFIG_HOME="+config, "XDG_CACHE_HOME="+t.TempDir())
	b, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("hello failed: %v\n%s", err, b)
	}
	out := string(b)
	for _, want := range []string{
		"`snapshots/how-we-work.md`, last taken",
		"> plans come first, and silence means proceed.",
		"Recommend one thing and do it.",
		"A draft is up: `drafts/plan.draft.md`",
		"Housekeeping: `snapshots/housekeeping.md`",
		"1 open guess came due since the last housekeeping round",
		"Silence means proceed works for us (alpha)",
		"1 commit since the last with a `Plan:` trailer",
		"touched files entries are anchored in: `src.txt`.",
		"2 views edited after their take, not weighed since: `snapshots/housekeeping.md` (",
		"`snapshots/how-we-work.md` (not yet committed)",
		"Not served here now.",
		"## Docs here",
		"- How do we deploy? (`docs/deploy.md`): With one command.",
	} {
		if !strings.Contains(out, want) {
			t.Errorf("hello doesn't say %q:\n%s", want, out)
		}
	}

	if strings.Index(out, "## Docs here") > strings.Index(out, "## What's come due") {
		t.Errorf("docs should come before what's come due:\n%s", out)
	}
	if strings.Contains(out, "theseus.css") {
		t.Errorf("a commit touching nothing anchored was listed:\n%s", out)
	}

	// Without the person's file, it says where it would be and whose it is.
	cmd = exec.Command(build(t), "hello")
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "XDG_CONFIG_HOME="+t.TempDir(), "XDG_CACHE_HOME="+t.TempDir())
	b, _ = cmd.CombinedOutput()
	if !strings.Contains(string(b), "how-i-work.md` isn't there. It's yours, not the repository's") {
		t.Errorf("no word on the missing file:\n%s", b)
	}
}
