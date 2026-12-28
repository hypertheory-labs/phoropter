package main

// phoropter hello (vicuna): the first thing run in a session, by an agent or a
// person. How we work here, how you work, what's come due, and where it's
// served. It writes nothing and needs no server.

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/hypertheory-labs/phoropter/internal/site"
	"github.com/hypertheory-labs/phoropter/internal/workshop"
)

const (
	howWeWorkFile    = "snapshots/how-we-work.md"
	housekeepingFile = "snapshots/housekeeping.md"
	// A guess from a plan older than this, still open, has come due: most say
	// "after a week" or sooner.
	guessDue = 7 * 24 * time.Hour
	// Housekeeping's default rhythm: at least every two weeks of work.
	housekeepingDue = 14 * 24 * time.Hour
)

// hello is what `phoropter hello` prints, and what the workshop's "more" shows.
func hello(s *site.Site, root, url string, now time.Time) string {
	var b strings.Builder
	fmt.Fprintf(&b, "# Hello from phoropter, in %s at %s\n\n", s.RepoName, s.Generated.Short)

	b.WriteString("## How we work here\n\n")
	b.WriteString(howWeWork(s, root, url) + "\n\n")

	b.WriteString("## How you work\n\n")
	b.WriteString(howIWork() + "\n\n")

	if docs := docsHere(s, url); docs != "" {
		b.WriteString("## Docs here\n\n" + docs + "\n")
	}

	b.WriteString("## What's come due\n\n")
	due := comeDue(s, root, url, now)
	if len(due) == 0 {
		b.WriteString("Nothing.\n\n")
	}
	for _, d := range due {
		b.WriteString("- " + d + "\n")
	}
	if len(due) > 0 {
		b.WriteString("\n")
	}

	b.WriteString("## Where it's served\n\n")
	if url != "" {
		fmt.Fprintf(&b, "The record at %s, the workshop at %ss/.\n", url, url)
	} else {
		b.WriteString("Not served here now. `phoropter` serves it, in the background if you like.\n")
	}
	return b.String()
}

// docsHere lists the docs, each by its title and first sentence, adopted ones
// with where they came from, so an agent asked for something a doc covers
// knows to open it (dornick). Past maxDocs, the last changed, and where the
// rest are.
const maxDocs = 20

func docsHere(s *site.Site, url string) string {
	type doc struct{ file, title, opening, date string }
	var docs []doc
	// In the order docs/index.md gives them (lisere), then what's published that it doesn't link.
	listed := map[string]bool{}
	for _, g := range site.DocsInOrder(s) {
		listed[g.File] = true
		d := doc{file: g.File, title: g.Title, opening: firstSentence(g.Opening)}
		if g.Changed != nil {
			d.date = g.Changed.Date
		}
		docs = append(docs, d)
	}
	for _, p := range s.Published {
		if !strings.HasSuffix(p.File, ".md") || listed[p.File] {
			continue
		}
		d := doc{file: p.File, title: p.Title, opening: firstSentence(p.Opening)}
		if p.Changed != nil {
			d.date = p.Changed.Date
		}
		docs = append(docs, d)
	}
	for _, a := range s.Adopted {
		if !strings.HasSuffix(a.File, ".md") {
			continue
		}
		from := "adopted"
		if a.From != "" {
			from = "adopted from " + a.From
		}
		d := doc{file: a.File, title: a.Title, opening: from}
		if a.Changed != nil {
			d.date = a.Changed.Date
		}
		docs = append(docs, d)
	}
	if len(docs) == 0 {
		return ""
	}
	more := ""
	if len(docs) > maxDocs {
		sort.SliceStable(docs, func(i, j int) bool { return docs[i].date > docs[j].date })
		where := "`docs/` on the site"
		if url != "" {
			where = url + "docs/"
		}
		more = fmt.Sprintf("\nThese are the %d last changed of %d; %s lists them all.\n", maxDocs, len(docs), where)
		docs = docs[:maxDocs]
	}
	var b strings.Builder
	b.WriteString("Before doing something one of these covers, read it.\n\n")
	for _, d := range docs {
		line := fmt.Sprintf("- %s (`%s`)", d.title, d.file)
		if d.opening != "" {
			line += ": " + d.opening
		}
		b.WriteString(line + "\n")
	}
	return b.String() + more
}

// firstSentence: up to the first full stop followed by a space, or all of it.
func firstSentence(t string) string {
	if i := strings.Index(t, ". "); i >= 0 {
		return t[:i+1]
	}
	return t
}

func snapshotNamed(s *site.Site, file string) *site.Snapshot {
	for _, sn := range s.Snapshots {
		if sn.File == file {
			return sn
		}
	}
	return nil
}

func howWeWork(s *site.Site, root, url string) string {
	if sn := snapshotNamed(s, howWeWorkFile); sn != nil {
		out := fmt.Sprintf("`%s`, last taken %s. Read it whole before other work. Its view:\n\n", sn.File, sn.Taken[1])
		if sn.View != "" {
			out += "> " + strings.ReplaceAll(sn.View, "\n", "\n> ")
		}
		return out
	}
	if first := oldestPlan(s); first != nil {
		return fmt.Sprintf("No how-we-work view yet (`%s`). The oldest plan is `%s`, \"%s\": when it's this repository's \"How we work here\", read it and its revisits before other work, and taking the view from them is how a repository gets one. Otherwise how this repository works is only in the agent's instructions file.", howWeWorkFile, first.File, first.Doc.Doc.Title)
	}
	if _, err := os.Stat(filepath.Join(root, draftPath)); err == nil {
		about := "the site's `about/`"
		if url != "" {
			about = url + "about/"
		}
		return fmt.Sprintf("The first plan is still a draft, `%s`. Work through it with the person before anything else. Anyone new to phoropter: %s says what it is.", draftPath, about)
	}
	return "Nothing yet. `phoropter init` writes the first plan, \"How we work here\", as a draft."
}

// oldestPlan: the oldest plan, by the commit that added it.
func oldestPlan(s *site.Site) *site.Plan {
	plans := append([]*site.Plan(nil), s.Plans...)
	sort.SliceStable(plans, func(i, j int) bool { return addedTime(plans[i]) < addedTime(plans[j]) })
	if len(plans) == 0 {
		return nil
	}
	return plans[0]
}

func addedTime(p *site.Plan) int64 {
	if p.Added == nil {
		return 1 << 62
	}
	return p.Added.Time
}

// howIWorkPath is the person's own file, beside their settings.
func howIWorkPath() string {
	return filepath.Join(workshop.ConfigDir(), "phoropter", "how-i-work.md")
}

func howIWork() string {
	path := howIWorkPath()
	text, err := os.ReadFile(path)
	if err != nil || strings.TrimSpace(string(text)) == "" {
		return fmt.Sprintf("`%s` isn't there. It's yours, not the repository's: how you like to work, in a few lines, read by any agent in any repository through this command. `phoropter guide` says what goes in it.", tilde(path))
	}
	return fmt.Sprintf("From `%s`:\n\n%s", tilde(path), strings.TrimSpace(string(text)))
}

func tilde(path string) string {
	if home, err := os.UserHomeDir(); err == nil && strings.HasPrefix(path, home+string(filepath.Separator)) {
		return "~" + path[len(home):]
	}
	return path
}

func comeDue(s *site.Site, root, url string, now time.Time) []string {
	var due []string
	if _, err := os.Stat(filepath.Join(root, draftPath)); err == nil {
		where := ""
		if url != "" {
			where = ", at " + url + "draft/"
		}
		due = append(due, fmt.Sprintf("A draft is up: `%s`%s. Read it, and its notes, before other work.", draftPath, where))
	}
	if line := housekeeping(s, root, now); line != "" {
		due = append(due, line)
	}
	if line := guessesDue(s, root, url, now); line != "" {
		due = append(due, line)
	}
	if n := site.StandingDeferrals(s); n > 0 {
		where := "`deferred/` on the site lists them"
		if url != "" {
			where = url + "deferred/ lists them"
		}
		word := map[bool]string{true: "1 deferral is", false: fmt.Sprintf("%d deferrals are", n)}[n == 1]
		due = append(due, fmt.Sprintf("%s standing, each with what would bring it back: %s; a round asks whether any has come back.", word, where))
	}
	due = append(due, editedSinceTake(s, root)...)
	if line := redecorated(s, root); line != "" {
		due = append(due, line)
	}
	return due
}

// editedSinceTake: views whose file changed after the commit that last set
// their at:, or that have edits not yet committed (kasha). A take is a claim of
// having weighed the view; an edit since hasn't been weighed, whoever made it.
func editedSinceTake(s *site.Site, root string) []string {
	dirty := map[string]bool{}
	if out, err := git(root, "status", "--porcelain", "-uno", "--", "snapshots/"); err == nil {
		for _, l := range strings.Split(out, "\n") {
			if len(l) > 3 {
				dirty[strings.TrimSpace(l[3:])] = true
			}
		}
	}
	var edited []string
	files := []string{}
	for _, sn := range s.Snapshots {
		files = append(files, sn.File)
	}
	for _, file := range files {
		var after []string
		if since := weighedAt(root, file); since != "" {
			if log, err := git(root, "log", "--format=%h", since+"..HEAD", "--", file); err == nil {
				after = strings.Fields(log)
			}
		}
		if len(after) == 0 && !dirty[file] {
			continue
		}
		how := after
		if dirty[file] {
			how = append(how, "not yet committed")
		}
		edited = append(edited, fmt.Sprintf("`%s` (%s)", file, strings.Join(how, ", ")))
	}
	if len(edited) == 0 {
		return nil
	}
	sort.Strings(edited)
	return []string{fmt.Sprintf("%s edited after %s take, not weighed since: %s. Weigh each edit: does it contradict the view, extend it, go unsupported, or leave something out? Then retake the view, or commit what the weighing found with a "+"`Weighed: <file>`"+" trailer.", map[bool]string{true: "1 view", false: fmt.Sprintf("%d views", len(edited))}[len(edited) == 1], map[bool]string{true: "its", false: "their"}[len(edited) == 1], strings.Join(edited, "; "))}
}

// weighedAt: the last commit that weighed a view whole: the one that last set
// its at: (a take), or a later one carrying a `Weighed: <file>` trailer, which
// weighs an edit without claiming to have weighed the whole view again.
func weighedAt(root, file string) string {
	take, _ := git(root, "log", "-1", "--format=%H", "-G^at: ", "--", file)
	weighed, _ := git(root, "log", "-1", "--format=%H", "-F", "--grep=Weighed: "+file)
	take, weighed = strings.TrimSpace(take), strings.TrimSpace(weighed)
	if weighed == "" || take == "" {
		return take
	}
	if _, err := git(root, "merge-base", "--is-ancestor", take, weighed); err == nil {
		return weighed
	}
	return take
}

// anchoredFiles: each file some entry is anchored in, at it or at a symbol
// defined in it, with how many entries.
func anchoredFiles(s *site.Site) map[string]int {
	files := map[string]int{}
	for _, p := range s.Places {
		switch {
		case p.Kind == "file":
			files[p.Full] += len(p.Refs)
		case p.Definition != nil:
			files[p.Definition.File] += len(p.Refs)
		}
	}
	return files
}

func housekeeping(s *site.Site, root string, now time.Time) string {
	sn := snapshotNamed(s, housekeepingFile)
	if sn == nil {
		if len(s.Plans) == 0 {
			return ""
		}
		return fmt.Sprintf("No housekeeping view yet (`%s`), with %s. The guide's \"Housekeeping\" says how a round goes.", housekeepingFile, plural(len(s.Plans), "plan"))
	}
	since := 0
	if sn.AtCommit != nil {
		after := map[string]bool{}
		if out, err := git(root, "rev-list", sn.AtCommit.SHA+"..HEAD"); err == nil {
			for _, h := range strings.Fields(out) {
				after[h] = true
			}
		}
		for _, p := range s.Plans {
			if p.Added != nil && after[p.Added.SHA] {
				since++
			}
		}
	}
	taken, err := time.Parse("2006-01-02", takenOn(root, sn))
	age := ""
	old := false
	if err == nil {
		days := int(now.Sub(taken).Hours() / 24)
		age = fmt.Sprintf(", taken %s ago", plural(days, "day"))
		old = now.Sub(taken) >= housekeepingDue
	}
	if !old && since < 12 {
		return ""
	}
	return fmt.Sprintf("Housekeeping: `%s`%s, with %s since. A round is due.", housekeepingFile, age, plural(since, "plan"))
}

// takenOn: the day a view was taken, its at: commit's, or the day the file was
// last written when at: isn't a commit here.
func takenOn(root string, sn *site.Snapshot) string {
	if sn.AtCommit != nil {
		if out, err := git(root, "log", "-1", "--format=%cs", sn.AtCommit.SHA); err == nil && strings.TrimSpace(out) != "" {
			return strings.TrimSpace(out)
		}
	}
	return sn.Taken[1]
}

// guessesDue: open guesses that came due since the last housekeeping round, a
// week after their plan; older ones were that round's to ask.
func guessesDue(s *site.Site, root, url string, now time.Time) string {
	var since time.Time
	if sn := snapshotNamed(s, housekeepingFile); sn != nil {
		since, _ = time.Parse("2006-01-02", takenOn(root, sn))
	}
	var titles []string
	for _, st := range site.Streams(s) {
		if st.Verdict != "" && st.Verdict != "not tested" {
			continue
		}
		date, err := time.Parse("2006-01-02", st.First.Plan.Date)
		if err != nil || now.Sub(date) < guessDue || !date.Add(guessDue).After(since) {
			continue
		}
		titles = append(titles, fmt.Sprintf("%s (%s)", st.First.Entry.Title, st.First.Plan.Name))
	}
	if len(titles) == 0 {
		return ""
	}
	where := "`guesses/` on the site lists them"
	if url != "" {
		where = url + "guesses/ lists them"
	}
	shown := titles
	more := ""
	if len(shown) > 3 {
		shown, more = shown[:3], fmt.Sprintf("; and %d more", len(titles)-3)
	}
	return fmt.Sprintf("%s came due since the last housekeeping round, a week after their plans: %s%s. %s; a housekeeping round asks them in one batch.", plural(len(titles), "open guess"), strings.Join(shown, "; "), more, where)
}

// redecorated: commits since the last one with a Plan: trailer that touch a
// file an entry is anchored in (kasha). Plans and views are the check above;
// a change nothing claims anything about is nobody's business.
func redecorated(s *site.Site, root string) string {
	anchored := anchoredFiles(s)
	last, err := git(root, "log", "-1", "--format=%H", "--grep=^Plan: ")
	last = strings.TrimSpace(last)
	if err != nil || last == "" {
		return ""
	}
	out, err := git(root, "log", "--format=%x00%h", "--name-only", last+"..HEAD")
	if err != nil {
		return ""
	}
	var unplanned []string
	touched := map[string]bool{}
	for _, c := range strings.Split(out, "\x00")[1:] {
		lines := strings.Fields(c)
		if len(lines) == 0 {
			continue
		}
		counts := false
		for _, f := range lines[1:] {
			if anchored[f] > 0 && !strings.HasPrefix(f, "plans/") && !strings.HasPrefix(f, "snapshots/") {
				counts, touched[f] = true, true
			}
		}
		if counts {
			unplanned = append(unplanned, lines[0])
		}
	}
	if len(unplanned) == 0 {
		return ""
	}
	short, _ := git(root, "rev-parse", "--short", last)
	var files []string
	for f := range touched {
		files = append(files, fmt.Sprintf("`%s`", f))
	}
	sort.Strings(files)
	return fmt.Sprintf("%s since the last with a `Plan:` trailer (%s) touched files entries are anchored in: %s. `phoropter affected --since %s` says which entries; offer to write the plan afterwards, sourced as reconstructed, and nothing more.", plural(len(unplanned), "commit"), strings.Join(unplanned, ", "), strings.Join(files, ", "), strings.TrimSpace(short))
}

func git(root string, args ...string) (string, error) {
	out, err := exec.Command("git", append([]string{"-C", root}, args...)...).Output()
	return string(out), err
}

func plural(n int, word string) string {
	if n == 1 {
		return "1 " + word
	}
	if strings.HasSuffix(word, "ss") {
		return fmt.Sprintf("%d %ses", n, word)
	}
	return fmt.Sprintf("%d %ss", n, word)
}
