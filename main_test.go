package main

import (
	"encoding/json"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/hypertheory-labs/phoropter/internal/site"
)

func TestRepoRootWalksUpToGit(t *testing.T) {
	root := t.TempDir()
	os.Mkdir(filepath.Join(root, ".git"), 0o755)
	os.MkdirAll(filepath.Join(root, "a", "b"), 0o755)
	if got := repoRoot(filepath.Join(root, "a", "b")); got != root {
		t.Errorf("root = %s", got)
	}
	if repoRoot(t.TempDir()) != "" {
		t.Error("found a repository where there's none")
	}
}

// One file per server: a second server for the same repository that has since
// stopped is tidied away, and the live one's record is untouched.
func TestServingURLFindsTheLiveServer(t *testing.T) {
	t.Setenv("XDG_CACHE_HOME", t.TempDir())
	root := t.TempDir()
	if servingURL(root) != "" {
		t.Fatal("nothing is serving")
	}
	write := func(pid int, url string, started int64) string {
		f := servingFile(root, pid)
		os.MkdirAll(filepath.Dir(f), 0o755)
		b, _ := json.Marshal(map[string]any{"url": url, "root": root, "pid": pid, "started": started})
		os.WriteFile(f, b, 0o644)
		return f
	}
	// Alive is a port that answers (chiffon), so the live one listens and the
	// stopped one's port was open and is closed now.
	live, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer live.Close()
	stopped, _ := net.Listen("tcp", "127.0.0.1:0")
	stopped.Close()
	liveURL := fmt.Sprintf("http://localhost:%d/", live.Addr().(*net.TCPAddr).Port)
	mine := write(os.Getpid(), liveURL, 1)
	gone := write(1<<22+7, fmt.Sprintf("http://localhost:%d/", stopped.Addr().(*net.TCPAddr).Port), 2)
	if got := servingURL(root); got != liveURL {
		t.Errorf("url = %s", got)
	}
	if _, err := os.Stat(gone); err == nil {
		t.Error("the stopped server's file wasn't tidied")
	}
	if _, err := os.Stat(mine); err != nil {
		t.Error("the live server's file is gone")
	}
}

// dimity: two indexers for one extension list their symbols under a heading
// each, and --scheme picks one. Fakes on a PATH of their own.
func TestSymbolsGroupsBySchemeAndPicksOne(t *testing.T) {
	bin := t.TempDir()
	for _, scheme := range []string{"alpha", "beta"} {
		script := "#!/usr/bin/env node\nconst out = { indexer: '" + scheme + "-indexer', version: '0', scheme: '" + scheme + "', extensions: ['.go'] };\nif (process.argv[2] === '--describe') { console.log(JSON.stringify(out)); process.exit(0) }\nconsole.log(JSON.stringify({ ...out, packages: { p: { definitions: { '" + scheme + " gomod p . main#': ['main.go', 1, 2] } } } }));\n"
		os.WriteFile(filepath.Join(bin, "phoropter-index-"+scheme), []byte(script), 0o755)
	}
	exe := build(t)
	run := func(args ...string) string {
		cmd := exec.Command(exe, append([]string{"symbols", "main.go"}, args...)...)
		cmd.Env = append(os.Environ(), "PATH="+bin+":"+os.Getenv("PATH"), "PHOROPTER_INDEXERS="+t.TempDir())
		out, _ := cmd.CombinedOutput()
		return string(out)
	}
	both := run()
	if !strings.Contains(both, "alpha (alpha-indexer):\n  1–2        alpha gomod p . main#") || !strings.Contains(both, "beta (beta-indexer):\n") {
		t.Errorf("both:\n%s", both)
	}
	if one := run("--scheme", "beta"); strings.Contains(one, "alpha") || !strings.HasPrefix(one, "1–2") {
		t.Errorf("one:\n%s", one)
	}
}

func build(t *testing.T) string {
	exe := filepath.Join(t.TempDir(), "phoropter")
	if out, err := exec.Command("go", "build", "-o", exe, ".").CombinedOutput(); err != nil {
		t.Fatal(string(out))
	}
	return exe
}

// poplin: "nothing defined" says what phoropter can tell. The course
// repository's shape: two copies of one project, diverged, and only the first
// path's indexed; a Program.cs of top-level statements; and a file with
// changes that aren't committed.
func TestSymbolsSaysWhyNothingIsDefined(t *testing.T) {
	repo := t.TempDir()
	files := map[string]string{
		"instructor/Software.Api/Vendors/Api.cs": "class Api {\n  void Get() {}\n  void Post() {}\n}\n",
		"student/Software.Api/Vendors/Api.cs":    "class Api {\n  void Get() {}\n}\n",
		"instructor/Software.Api/Program.cs":     "var app = Build();\napp.Run();\n",
	}
	for name, body := range files {
		os.MkdirAll(filepath.Join(repo, filepath.Dir(name)), 0o755)
		os.WriteFile(filepath.Join(repo, name), []byte(body), 0o644)
	}
	for _, args := range [][]string{{"init", "-q"}, {"add", "."}, {"-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "copies"}} {
		if out, err := exec.Command("git", append([]string{"-C", repo}, args...)...).CombinedOutput(); err != nil {
			t.Fatal(string(out))
		}
	}
	bin := t.TempDir()
	script := `#!/bin/sh
if [ "$1" = --describe ]; then echo '{"indexer":"fake","version":"0","scheme":"fake","extensions":[".cs"]}'; exit 0; fi
echo '{"indexer":"fake","version":"0","scheme":"fake","packages":{"Software.Api":{"definitions":{"fake nuget Software.Api . Software/Api/Vendors/Api#":["instructor/Software.Api/Vendors/Api.cs",1,4]}}}}'
`
	os.WriteFile(filepath.Join(bin, "phoropter-index-fake"), []byte(script), 0o755)
	exe := build(t)
	run := func(file string) string {
		cmd := exec.Command(exe, "symbols", filepath.Join(repo, file), "--scheme", "fake")
		cmd.Env = append(os.Environ(), "PATH="+bin+":"+os.Getenv("PATH"), "PHOROPTER_INDEXERS="+t.TempDir())
		out, _ := cmd.CombinedOutput()
		return string(out)
	}
	if out := run("student/Software.Api/Vendors/Api.cs"); !strings.Contains(out, "instructor/Software.Api/Vendors/Api.cs is indexed instead") {
		t.Errorf("the losing copy:\n%s", out)
	}
	if out := run("instructor/Software.Api/Program.cs"); !strings.Contains(out, "no named declarations") || strings.Contains(out, "uncommitted") {
		t.Errorf("top-level statements:\n%s", out)
	}
	os.WriteFile(filepath.Join(repo, "student/Software.Api/Vendors/Api.cs"), []byte("class Api {}\n"), 0o644)
	if out := run("student/Software.Api/Vendors/Api.cs"); !strings.Contains(out, "changes that aren't committed") {
		t.Errorf("a changed file:\n%s", out)
	}
}

func TestCopyOf(t *testing.T) {
	indexed := []string{"a/x/Vendors/Api.cs", "b/Other/Api.cs", "Program.cs"}
	for rel, want := range map[string]string{
		"s/x/Vendors/Api.cs": "a/x/Vendors/Api.cs",
		"s/y/Vendors/Api.cs": "a/x/Vendors/Api.cs",
		"s/Api.cs":           "",
		"s/Program.cs":       "",
	} {
		if got := copyOf(rel, indexed); got != want {
			t.Errorf("copyOf(%s) = %q, want %q", rel, got, want)
		}
	}
}

// init writes the template as the one draft, based at the commit given, and
// never replaces a draft that's there (muslin).
func TestInitWritesTheFirstDraftOnce(t *testing.T) {
	root := t.TempDir()
	if err := writeFirstDraft(root, "abc1234", false); err != nil {
		t.Fatal(err)
	}
	b, _ := os.ReadFile(filepath.Join(root, draftPath))
	draft := string(b)
	if !strings.HasPrefix(draft, "---\nbase: abc1234\n---\n") || strings.Contains(draft, "{{") {
		t.Errorf("base not filled in:\n%.80s", draft)
	}
	if !strings.Contains(draft, "# How we work here") {
		t.Error("not the template")
	}
	os.WriteFile(filepath.Join(root, draftPath), []byte("someone's draft"), 0o644)
	if err := writeFirstDraft(root, "abc1234", false); err != errDraftExists {
		t.Errorf("err = %v, want errDraftExists", err)
	}
	if b, _ := os.ReadFile(filepath.Join(root, draftPath)); string(b) != "someone's draft" {
		t.Error("replaced an existing draft")
	}
}

// The walkthrough names the instructions file the repository has, carries
// the pointer, and gives the address when a server is running.
func TestInitWalkthrough(t *testing.T) {
	root := t.TempDir()
	if got := instructionsFile(root); !strings.Contains(got, "CLAUDE.md or AGENTS.md") {
		t.Errorf("no instructions: %q", got)
	}
	os.WriteFile(filepath.Join(root, "AGENTS.md"), nil, 0o644)
	if got := instructionsFile(root); got != "AGENTS.md" {
		t.Errorf("AGENTS.md only: %q", got)
	}
	os.MkdirAll(filepath.Join(root, "plans"), 0o755)
	for _, f := range []string{"2026-01-01-a.md", "2026-01-01-a.as-built.md", "2026-01-02-b.md"} {
		os.WriteFile(filepath.Join(root, "plans", f), nil, 0o644)
	}
	served := initWalkthrough(root, "http://localhost:4191/", countPlans(root), seen{40, 120})
	for _, want := range []string{"   AGENTS.md:", "\n----\n" + pointer + "\n----\n", "http://localhost:4191/draft/", "http://localhost:4191/s/", "http://localhost:4191/about/ says what it is", "already has 2 plans", "has history (40 commits, 120 files)"} {
		if !strings.Contains(served, want) {
			t.Errorf("walkthrough lacks %q:\n%s", want, served)
		}
	}
	if strings.Contains(served, "phoropter ui") {
		t.Errorf("the terminal reader is retired:\n%s", served)
	}
	if fresh := initWalkthrough(t.TempDir(), "", 0, seen{1, 0}); strings.Contains(fresh, "already has") || !strings.Contains(fresh, "Run phoropter") || !strings.Contains(fresh, "new repository (1 commit, no files yet") {
		t.Errorf("fresh repository:\n%s", fresh)
	}
}

// A new repository's first plan suggests the build plan and doesn't claim
// code from before the plans; one with history gets muslin's text (gingham).
func TestFirstPlanFitsTheRepository(t *testing.T) {
	read := func(isNew bool) string {
		root := t.TempDir()
		if err := writeFirstDraft(root, "abc1234", isNew); err != nil {
			t.Fatal(err)
		}
		b, _ := os.ReadFile(filepath.Join(root, draftPath))
		return string(b)
	}
	fresh, old := read(true), read(false)
	if !strings.Contains(fresh, "usually how it builds") || strings.Contains(fresh, "written before these plans") {
		t.Errorf("new repository's draft:\n%s", fresh)
	}
	if strings.Contains(old, "usually how it builds") || !strings.Contains(old, "written before these plans") {
		t.Errorf("history's draft:\n%s", old)
	}
	for _, d := range []string{fresh, old} {
		if strings.Contains(d, "{{") || !strings.Contains(d, "the agent offers a little archaeology") {
			t.Errorf("template not filled:\n%s", d)
		}
	}
}

// init counts commits and the files that aren't boilerplate, and draws
// gingham's line at under 5 commits and at most 10 files.
func TestLookCountsWhatIsntBoilerplate(t *testing.T) {
	root := t.TempDir()
	git := func(args ...string) {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	git("init", "-q")
	for _, f := range []string{"README.md", "LICENSE", ".gitignore", "AGENTS.md", "main.ts", "docs/README.md"} {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte("x"), 0o644)
	}
	git("add", ".")
	git("commit", "-q", "-m", "one")
	if got := look(root); got != (seen{1, 2}) || !got.isNew() {
		t.Errorf("look = %+v, want 1 commit and 2 files (main.ts, docs/README.md), new", got)
	}
	for _, s := range []seen{{5, 0}, {1, 11}} {
		if s.isNew() {
			t.Errorf("%+v counted as new", s)
		}
	}
}

// The README shows the pointer init prints, and the two mustn't drift apart:
// a second copy that disagrees is what muslin set out to end.
func TestREADMEShowsThePointerInitPrints(t *testing.T) {
	b, err := os.ReadFile("README.md")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(b), pointer) {
		t.Error("README.md's pointer isn't the one phoropter init prints")
	}
}

// doctor names the fix at the level a newcomer is stuck at: no clone, a
// clone without the toolchain, or the toolchain without the tool (grosgrain).
func TestDoctorSaysTheFixForEachLevel(t *testing.T) {
	needsGo := map[string]int{"scip-go": 2}
	cases := []struct {
		name  string
		facts doctorFacts
		want  string
	}{
		{"no clone, Go", doctorFacts{git: "git", schemes: needsGo}, "fix: go install github.com/hypertheory-labs/phoropter/cmd/phoropter-index-scip-go@latest"},
		{"no clone, TypeScript", doctorFacts{git: "git", schemes: map[string]int{"scip-typescript": 1}}, "git clone https://github.com/hypertheory-labs/phoropter"},
		{"no Go", doctorFacts{git: "git", firstParty: "/p/indexers", schemes: needsGo,
			unavailable: []site.Unavailable{{Where: "/p/indexers/go"}}}, "runs on Go 1.25"},
		{"no scip-go", doctorFacts{git: "git", firstParty: "/p/indexers", schemes: needsGo,
			indexers: []site.IndexerInfo{{Indexer: "phoropter-index-go", Scheme: "scip-go",
				Needs: []site.Need{{What: "scip-go", Install: "go install scip-go"}}}}}, "fix: go install scip-go"},
		{"someone else's scheme", doctorFacts{git: "git", firstParty: "/p/indexers", schemes: map[string]int{"roslyn": 1}},
			"phoropter-index-roslyn on PATH"},
	}
	for _, c := range cases {
		out, missing := c.facts.report()
		if !missing || !strings.Contains(out, c.want) {
			t.Errorf("%s: missing=%v, want %q in:\n%s", c.name, missing, c.want, out)
		}
	}
	installed := doctorFacts{git: "git", schemes: needsGo,
		indexers: []site.IndexerInfo{{Indexer: "phoropter-index-go", Scheme: "scip-go"}}}
	if out, missing := installed.report(); missing || strings.Contains(out, "isn't in a clone") {
		t.Errorf("installed without a clone: missing=%v, and no clone is needed\n%s", missing, out)
	}
	ready := doctorFacts{git: "git", firstParty: "/p/indexers", schemes: needsGo,
		indexers: []site.IndexerInfo{{Indexer: "phoropter-index-go", Scheme: "scip-go"}}}
	if out, missing := ready.report(); missing || !strings.Contains(out, "ok    scip-go, 2 symbol anchors") {
		t.Errorf("ready: missing=%v\n%s", missing, out)
	}
	if out, missing := (doctorFacts{git: "git", schemes: map[string]int{}}).report(); missing || !strings.Contains(out, "no indexer is needed yet") {
		t.Errorf("no symbols: missing=%v\n%s", missing, out)
	}
}

// phoropter url drops a record whose server is gone by asking its port, not
// its process, which Windows can't signal (chiffon).
func TestAnswersAsksThePort(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	url := fmt.Sprintf("http://localhost:%d/", ln.Addr().(*net.TCPAddr).Port)
	if !answers(url) {
		t.Error("a listening port didn't answer")
	}
	ln.Close()
	if answers(url) {
		t.Error("a closed port answered")
	}
}

// symbols says what an indexer needs, and how to get an indexer it doesn't
// have, instead of sending you to doctor, which only knows what plans anchor
// (cambric).
func TestSymbolsSaysWhatItNeeds(t *testing.T) {
	bin := t.TempDir()
	script := "#!/usr/bin/env node\nconsole.log(JSON.stringify({ indexer: 'gamma-indexer', version: '0', scheme: 'gamma', extensions: ['.go'], needs: [{ what: 'gammac', install: 'brew install gammac' }] }));\n"
	os.WriteFile(filepath.Join(bin, "phoropter-index-gamma"), []byte(script), 0o755)
	exe := build(t)
	run := func(file string, args ...string) string {
		cmd := exec.Command(exe, append([]string{"symbols", file}, args...)...)
		cmd.Env = append(os.Environ(), "PATH="+bin+":"+os.Getenv("PATH"), "PHOROPTER_INDEXERS="+t.TempDir())
		out, _ := cmd.CombinedOutput()
		return string(out)
	}
	if out := run("main.go", "--scheme", "gamma"); !strings.Contains(out, "gammac: brew install gammac") || strings.Contains(out, "doctor") {
		t.Errorf("needs:\n%s", out)
	}
	if out := run("published/guide.md"); !strings.Contains(out, "indexers/README.md") || strings.Contains(out, "doctor") {
		t.Errorf("no indexer for .md:\n%s", out)
	}
}

// The fix for a missing indexer is the same from doctor and from symbols.
func TestFirstPartyForExtensions(t *testing.T) {
	for ext, want := range map[string]string{".go": "scip-go", ".tsx": "scip-typescript", ".rb": ""} {
		if got := firstPartyFor(ext); got != want {
			t.Errorf("%s: %q, want %q", ext, got, want)
		}
	}
}

// The trial's plan anchored `*.lens files in the workspace` as a new path, and
// the whole site failed to build on Windows. Now that place gets a page that
// shows the text as written, and the rest builds (dupioni).
func TestABadAnchorDoesntStopTheSite(t *testing.T) {
	dir := t.TempDir()
	os.MkdirAll(filepath.Join(dir, "plans"), 0o755)
	os.WriteFile(filepath.Join(dir, "plans", "2026-11-19-marram.md"), []byte("---\nbase: HEAD\n---\n\n# Lenses\n\n## Decision: A lens file format\n- where (new): *.lens files in the workspace\n\n**Because (Copilot):** a test.\n"), 0o644)
	for _, args := range [][]string{{"init", "-q"}, {"add", "."}, {"-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "x"}} {
		if out, err := exec.Command("git", append([]string{"-C", dir}, args...)...).CombinedOutput(); err != nil {
			t.Fatal(string(out))
		}
	}
	out := t.TempDir()
	cmd := exec.Command(build(t), "build", "--out", out)
	cmd.Dir = dir
	if b, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("build failed: %v\n%s", err, b)
	}
	page, err := os.ReadFile(filepath.Join(out, "files", "not-a-path", "lens-files-in-the-workspace", "index.html"))
	if err != nil || !strings.Contains(string(page), "*.lens files in the workspace") {
		t.Errorf("no page showing the anchor as written: %v", err)
	}
}

// georgette: version answers without a repository or a server, and a first
// word that's neither a command nor a path is an error, not a second server.
func TestVersionAndAPathThatIsntThere(t *testing.T) {
	exe := build(t)
	outside := t.TempDir()
	for _, arg := range []string{"version", "--version"} {
		cmd := exec.Command(exe, arg)
		cmd.Dir = outside
		out, err := cmd.CombinedOutput()
		if err != nil || !strings.HasPrefix(string(out), "phoropter ") || strings.Contains(string(out), "unknown") {
			t.Errorf("%s: %v\n%s", arg, err, out)
		}
	}
	for _, args := range [][]string{{"vesion"}, {"build", "nope", "--out", t.TempDir()}, {"url", "nope"}} {
		cmd := exec.Command(exe, args...)
		cmd.Dir, _ = os.Getwd()
		out, err := cmd.CombinedOutput()
		if err == nil || !strings.Contains(string(out), "isn't a command, or a path here") {
			t.Errorf("%v: %v\n%s", args, err, out)
		}
	}
}

// crepe: check reads a plan, an as-built that isn't committed, or the draft
// from the working tree, says each anchor's status, and fails when one names
// something that isn't there. A draft also hears what's already been said.
func TestCheckSaysEachAnchorsStatus(t *testing.T) {
	exe := build(t)
	root := t.TempDir()
	git := func(args ...string) string {
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "user.name=t", "-c", "user.email=t@t"}, args...)...)
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
		return strings.TrimSpace(string(out))
	}
	write := func(f, text string) {
		os.MkdirAll(filepath.Dir(filepath.Join(root, f)), 0o755)
		os.WriteFile(filepath.Join(root, f), []byte(text), 0o644)
	}
	git("init", "-q")
	write("README.md", "# Thing\n\n## Setup\n\nRun `make`.\n")
	git("add", ".")
	git("commit", "-q", "-m", "one")
	base := git("rev-parse", "--short", "HEAD")
	write("plans/2026-01-01-alpha.md", "---\nbase: "+base+"\n---\n\n# Alpha\n\n## Decision: Setup says make\n- where: `README.md › Setup`\n- quote: `Run`\n\n**Because (t):** x.\n\n## Decline: Ninja\n- where: `README.md`\n\n**Because (t):** y.\n")
	git("add", ".")
	git("commit", "-q", "-m", "alpha")
	run := func(args ...string) (string, int) {
		cmd := exec.Command(exe, args...)
		cmd.Dir = root
		out, err := cmd.CombinedOutput()
		code := 0
		if e, ok := err.(*exec.ExitError); ok {
			code = e.ExitCode()
		}
		return string(out), code
	}
	if out, code := run("check", "plans/2026-01-01-alpha.md"); code != 0 || !strings.Contains(out, "Every anchor resolved (2)") {
		t.Errorf("plan: exit %d\n%s", code, out)
	}
	head := git("rev-parse", "--short", "HEAD")
	write("plans/2026-01-01-alpha.as-built.md", "---\nhead: "+head+"\n---\n\n# As built\n\n## Chose: Setup\n- where: `README.md › Install`\n\n**Because (t):** z.\n")
	out, code := run("check", "plans/2026-01-01-alpha.as-built.md")
	if code != 1 || !strings.Contains(out, "no-path") || !strings.Contains(out, "(its head:)") {
		t.Errorf("uncommitted as-built: exit %d\n%s", code, out)
	}
	write("drafts/plan.draft.md", "---\nbase: "+head+"\n---\n\n# Beta\n\n## Decision: More\n- where: `README.md`\n- where: `plans/2026-01-01-alpha.md › Nope`\n- where: `plans/2026-01-01-alpha.md › Ninja`\n\n**Because (t):** w.\n")
	out, code = run("check", "drafts/plan.draft.md")
	for _, want := range []string{"no-quote", "no-entry", "found", "already here: decline, `plans/2026-01-01-alpha.md › Ninja`", "1 of 3 anchors"} {
		if !strings.Contains(out, want) {
			t.Errorf("draft: no %q\n%s", want, out)
		}
	}
	if code != 1 {
		t.Errorf("draft: exit %d", code)
	}
	// Declines come before decisions, as the draft page orders them.
	if i, j := strings.Index(out, "decline, `plans/2026-01-01-alpha.md › Ninja`"), strings.Index(out, "decision, `plans/2026-01-01-alpha.md › Setup says make`"); i < 0 || j < 0 || i > j {
		t.Errorf("already here isn't declines then decisions:\n%s", out)
	}
	if out, code := run("check", "README.md"); code == 0 || !strings.Contains(out, "isn't a plan") {
		t.Errorf("README: exit %d\n%s", code, out)
	}
}

// habutai: indexes that couldn't be built are counted by reason, and point at
// doctor.
func TestUnbuiltGroupsByReason(t *testing.T) {
	if unbuilt(nil) != "" {
		t.Error("nothing failed, and it said something")
	}
	var failed []site.Failure
	for i := 0; i < 17; i++ {
		failed = append(failed, site.Failure{Reason: "no indexer for scip-go here"})
	}
	failed = append(failed, site.Failure{Reason: "phoropter-index-go found no package x"})
	want := "18 indexes that plans need couldn't be built here, so their anchors show no-index:\n" +
		"  17  no indexer for scip-go here\n" +
		"   1  phoropter-index-go found no package x\n" +
		"phoropter doctor says what this machine is missing.\n"
	if got := unbuilt(failed); got != want {
		t.Errorf("got:\n%s\nwant:\n%s", got, want)
	}
	if got := unbuilt(failed[:1]); !strings.HasPrefix(got, "1 index that plans need couldn't be built here, so its anchors") {
		t.Errorf("one: %s", got)
	}
}
