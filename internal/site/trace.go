package site

import (
	"fmt"
	"path"
	"regexp"
	"strconv"
	"strings"
)

// Traces (jersey): when a file anchor's quote isn't found at the generated
// commit, its lines are carried forward through git's diffs from the last of
// its own commits where it was found, so the page can say what's there now.
// The anchor stays as written; a trace is something the page reads.

// DiffHunk is one hunk of a -U0 diff of one file: old lines replaced by new.
// A count of 0 is a pure insertion (old side) or deletion (new side), placed
// after the line its start names.
type DiffHunk struct{ OldStart, OldCount, NewStart, NewCount int }

var hunkHeaderRE = regexp.MustCompile(`^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@`)

// ParseHunks reads the hunks of a -U0 diff of one file, in order.
func ParseHunks(diff string) []DiffHunk {
	var out []DiffHunk
	num := func(s string) int {
		if s == "" {
			return 1
		}
		n, _ := strconv.Atoi(s)
		return n
	}
	for _, line := range strings.Split(diff, "\n") {
		if m := hunkHeaderRE.FindStringSubmatch(line); m != nil {
			out = append(out, DiffHunk{num(m[1]), num(m[2]), num(m[3]), num(m[4])})
		}
	}
	return out
}

// Mapped is what a range of old lines became.
type Mapped struct {
	How      string // same (shifted at most), replaced, or removed
	From, To int    // the new lines; for removed, To is From-1: they went between To and From
}

// MapLines carries old lines lo..hi through a diff's hunks. It's the one
// line map: traces use it from a plan's commit to now, and an editor's view
// would use it from HEAD to a buffer.
func MapLines(hunks []DiffHunk, lo, hi int) Mapped {
	// where says where an old line lands: inside a hunk (to its new side), or
	// shifted by the hunks before it.
	where := func(n int, end bool) (int, bool) {
		shift := 0
		for _, h := range hunks {
			if h.OldCount > 0 && n >= h.OldStart && n < h.OldStart+h.OldCount {
				if end {
					return h.NewStart + h.NewCount - 1, true
				}
				if h.NewCount == 0 {
					return h.NewStart + 1, true
				}
				return h.NewStart, true
			}
			before := h.OldStart+h.OldCount-1 < n
			if h.OldCount == 0 {
				before = h.OldStart < n
			}
			if before {
				shift += h.NewCount - h.OldCount
			}
		}
		return n + shift, false
	}
	from, inLo := where(lo, false)
	to, inHi := where(hi, true)
	touched := inLo || inHi
	for _, h := range hunks {
		// A hunk strictly inside the range changes it too, an insertion included.
		if h.OldCount > 0 && h.OldStart > lo && h.OldStart+h.OldCount-1 < hi || h.OldCount == 0 && h.OldStart >= lo && h.OldStart < hi {
			touched = true
		}
	}
	switch {
	case !touched:
		return Mapped{How: "same", From: from, To: to}
	case to < from:
		return Mapped{How: "removed", From: from, To: from - 1}
	}
	return Mapped{How: "replaced", From: from, To: to}
}

// Trace is where a gone quote's lines went, from one commit to another.
type Trace struct {
	How       string // moved, replaced, or removed
	File      string // where they are now; for removed, where they were
	From, To  int    // the lines; for removed, To is From-1
	Marked    int    // for replaced: the line most like the quote
	Hunk      *Hunk
	Removed   string // for removed: madras's commit that changed the quote's count
	RemovedBy string // its subject, and Plan: trailer when it has one
	Others    int    // for moved elsewhere: how many more files have it
}

// TraceQuote follows quote, found in file at from, to the commit to. Nil
// when the quote isn't found at from either: there's nothing to carry.
func TraceQuote(repo *Repo, file, quote string, from, to Commit) *Trace {
	defer timed("TraceQuote: where a gone quote's lines went")()
	old, ok := repo.Show(from.SHA, file)
	if !ok {
		return nil
	}
	needle := strings.TrimSpace(quote)
	ms := findQuote(strings.Split(old, "\n"), needle)
	if len(ms) == 0 || len(ms[0]) == 0 {
		return nil
	}
	lo, hi := ms[0][0], ms[0][len(ms[0])-1]

	now := renamedAlong(repo, from.SHA, to.SHA, file)
	// The quote itself, in the file it was renamed to, or anywhere else.
	if now != file {
		if t := foundIn(repo, now, needle, to); t != nil {
			return t
		}
	}
	text, exists := repo.Show(to.SHA, now)
	if !exists {
		if t := foundElsewhere(repo, file, needle, to); t != nil {
			return t
		}
		t := &Trace{How: "removed", File: file}
		t.removedBy(repo, needle, from, to, file)
		return t
	}
	var diff string
	if now == file {
		diff, _ = repo.git("diff", "-U0", "--histogram", from.SHA, to.SHA, "--", file)
	} else {
		// Renamed: the two versions side by side, whatever git's rename
		// detection makes of the range as a whole.
		diff, _ = repo.git("diff", "-U0", "--histogram", from.SHA+":"+file, to.SHA+":"+now)
	}
	m := MapLines(ParseHunks(diff), lo, hi)
	lines := strings.Split(text, "\n")
	if m.How == "removed" {
		if t := foundElsewhere(repo, file, needle, to); t != nil {
			return t
		}
		t := &Trace{How: "removed", File: now, From: m.From, To: m.To}
		t.Hunk = spanHunk(lines, m.To-2, m.From+2, nil)
		t.removedBy(repo, needle, from, to, file)
		return t
	}
	t := &Trace{How: "replaced", File: now, From: m.From, To: m.To}
	best, score := m.From, -1.0
	for n := m.From; n <= m.To && n <= len(lines); n++ {
		if s := likeness(needle, lines[n-1]); s > score {
			best, score = n, s
		}
	}
	t.Marked = best
	if m.To-m.From < 40 {
		t.Hunk = spanHunk(lines, m.From, m.To, []int{best})
	} else {
		// A long replacement: what's around the line most like the quote.
		t.Hunk = spanHunk(lines, best-5, best+5, []int{best})
	}
	return t
}

func (t *Trace) removedBy(repo *Repo, quote string, from, to Commit, file string) {
	sha, subject, plan := removedBy(repo, quote, from.SHA, to.SHA, file)
	t.Removed = sha
	if sha != "" {
		t.RemovedBy = subject
		if plan != "" {
			t.RemovedBy += ", Plan: " + plan
		}
	}
}

// foundIn is a moved trace when the quote is in file at c.
func foundIn(repo *Repo, file, needle string, c Commit) *Trace {
	text, ok := repo.Show(c.SHA, file)
	if !ok {
		return nil
	}
	lines := strings.Split(text, "\n")
	ms := findQuote(lines, needle)
	if len(ms) == 0 || len(ms[0]) == 0 {
		return nil
	}
	m := ms[0]
	h := around(lines, m, 1, len(lines))
	return &Trace{How: "moved", File: file, From: m[0], To: m[len(m)-1], Hunk: &h}
}

// span_ is lines lo..hi (1-based, clamped) as a hunk, with marked lines.
func spanHunk(lines []string, lo, hi int, marked []int) *Hunk {
	lo, hi = max(1, lo), min(len(lines), hi)
	if marked == nil {
		marked = []int{}
	}
	return &Hunk{Start: lo, Lines: slice(lines, lo-1, hi), Marked: marked}
}

// foundElsewhere looks for the quote across the repository at c, by its
// longest line, and checks each candidate whole. Only files of the same kind
// as the one it left, and never a plan or a snapshot, which quote code.
func foundElsewhere(repo *Repo, from, needle string, c Commit) *Trace {
	defer timed("foundElsewhere: the quote in another file")()
	key := ""
	for _, l := range strings.Split(needle, "\n") {
		if l = strings.TrimSpace(l); len(l) > len(key) {
			key = l
		}
	}
	if len(key) < 8 {
		return nil // too short to mean the same code somewhere else
	}
	out, err := repo.git("grep", "-l", "-F", "-e", key, c.SHA, "--")
	if err != nil {
		return nil
	}
	var found *Trace
	for _, l := range strings.Split(strings.TrimSpace(out), "\n") {
		file := strings.TrimPrefix(l, c.SHA+":")
		if file == "" || path.Ext(file) != path.Ext(from) || strings.HasPrefix(file, "plans/") || strings.HasPrefix(file, SnapshotDir+"/") || strings.HasPrefix(file, DraftsDir+"/") {
			continue
		}
		if t := foundIn(repo, file, needle, c); t != nil {
			if found == nil {
				found = t
			} else {
				found.Others++
			}
		}
	}
	return found
}

// likeness of a line to a quote: twice their longest common subsequence of
// characters over their lengths, spacing ignored. 1 is the same text.
func likeness(quote, line string) float64 {
	a, b := []rune(strings.Join(strings.Fields(quote), " ")), []rune(strings.Join(strings.Fields(line), " "))
	if len(a) == 0 || len(b) == 0 {
		return 0
	}
	prev, cur := make([]int, len(b)+1), make([]int, len(b)+1)
	for i := 1; i <= len(a); i++ {
		for j := 1; j <= len(b); j++ {
			switch {
			case a[i-1] == b[j-1]:
				cur[j] = prev[j-1] + 1
			case prev[j] > cur[j-1]:
				cur[j] = prev[j]
			default:
				cur[j] = cur[j-1]
			}
		}
		prev, cur = cur, prev
	}
	return 2 * float64(prev[len(b)]) / float64(len(a)+len(b))
}

// Where says where the lines are now, in a clause.
func (t *Trace) Where() string {
	switch t.How {
	case "renamed":
		return fmt.Sprintf("the file is `%s` now, renamed, at %s", t.File, linesText(t.From, t.To))
	case "moved":
		s := fmt.Sprintf("the quote is in `%s` now, at %s", t.File, linesText(t.From, t.To))
		if t.Others > 0 {
			s += fmt.Sprintf(", and in %d other files", t.Others)
		}
		return s
	case "replaced":
		if t.From == t.To {
			return fmt.Sprintf("its lines were replaced by `%s` line %d", t.File, t.From)
		}
		return fmt.Sprintf("its lines were replaced by `%s` %s, and line %d is most like it", t.File, linesText(t.From, t.To), t.Marked)
	}
	s := "its lines were removed"
	if t.Removed != "" {
		s += fmt.Sprintf(", in `%s` (“%s”)", t.Removed, t.RemovedBy)
	}
	return s
}

// Words says the trace in a sentence, for the trace's own note.
func (t *Trace) Words(from Commit) string {
	if t.How == "moved" {
		return strings.ToUpper(t.Where()[:1]) + t.Where()[1:] + "."
	}
	return fmt.Sprintf("Since `%s`, %s.", from.Short, t.Where())
}

func linesText(from, to int) string {
	if from == to {
		return fmt.Sprintf("line %d", from)
	}
	return fmt.Sprintf("lines %d–%d", from, to)
}

// followRename gives gen, a generated view of an unquoted file anchor whose
// file is gone, a renamed trace to where git's renames took the file since
// from (calamanco): the whole file, or the anchor's section in it. False
// when git saw no rename, or the file or section isn't there now.
func followRename(repo *Repo, t Target, from Commit, gen *View) bool {
	defer timed("followRename: a gone file to its new name")()
	now := renamedAlong(repo, from.SHA, gen.SHA, t.File)
	if now == t.File {
		return false
	}
	text, ok := repo.Show(gen.SHA, now)
	if !ok {
		return false
	}
	lo, hi := 1, len(strings.Split(strings.TrimSuffix(text, "\n"), "\n"))
	// The section, when it's still there; when it was gone before the
	// rename, the file is still where the anchor's reader should look.
	if len(t.Path) > 0 {
		if sec, readable, _ := FindSection(now, text, t.Path); readable && sec.Matches > 0 {
			lo, hi = sec.Start, sec.End
		}
	}
	gen.Trace, gen.TracedFrom = &Trace{How: "renamed", File: now, From: lo, To: hi}, &from
	return true
}

// renamedAlong follows file through each rename git detected between from
// and to, one commit at a time, so a file renamed twice ends at its last
// name. from "" means all of to's history.
func renamedAlong(repo *Repo, from, to, file string) string {
	defer timed("renamedAlong: a file through its renames")()
	history := repo.renamesIn(to)
	var in map[string]bool
	if from != "" && from != to {
		out, err := repo.git("rev-list", from+".."+to)
		if err != nil {
			return file
		}
		in = map[string]bool{}
		for _, sha := range strings.Fields(out) {
			in[sha] = true
		}
	}
	cur := file
	for _, c := range history {
		if in != nil && !in[c.sha] {
			continue
		}
		for _, r := range c.renamed {
			if r[0] == cur {
				cur = r[1]
			}
		}
	}
	return cur
}

// renamesIn is every commit in to's history that renamed a file, oldest
// first, with what it renamed: the renames git detects in a commit don't
// depend on the range a log is asked over, so one log answers every range
// (grenfell). Nil when git can't say.
func (r *Repo) renamesIn(to string) []commitRenames {
	r.renamesMu.Lock()
	defer r.renamesMu.Unlock()
	if h, ok := r.renames[to]; ok {
		return h
	}
	out, err := r.git("-c", "core.quotepath=off", "log", "--reverse", "-M", "--diff-filter=R", "--name-status", "--format=%H", to)
	var history []commitRenames
	if err == nil {
		for _, line := range strings.Split(out, "\n") {
			f := strings.Split(line, "\t")
			switch {
			case len(f) == 1 && len(line) >= 40 && !strings.ContainsAny(line, " \t"):
				history = append(history, commitRenames{sha: line})
			case len(f) == 3 && strings.HasPrefix(f[0], "R") && len(history) > 0:
				c := &history[len(history)-1]
				c.renamed = append(c.renamed, [2]string{f[1], f[2]})
			}
		}
	}
	if r.renames == nil {
		r.renames = map[string][]commitRenames{}
	}
	r.renames[to] = history
	return history
}
