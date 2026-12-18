package site

import (
	"regexp"
	"strings"
)

// A lens's syntax (percale): a title, a line or two of intro, and one
// reference per line in the syntax a plan's where: uses, each optionally
// followed by a note. Phoropter no longer reads drafts/lenses/: lenses are the
// workshop's (barathea). The syntax stays, because a snapshot's evidence is
// written in it and affected prints its answers in it.

type Lens struct {
	Name       string // the file's name, without .md
	File       string // repo-relative
	Title      string
	Intro      string
	Closing    string // prose after the list (lawn)
	Repository string // the first commit's sha, as written
	Items      []LensItem
}

type LensItem struct {
	Ref, Note string
	Plan      *Plan
	Doc       *Doc
	Entry     *ResolvedEntry // nil for a whole plan
	Problem   string         // why it didn't resolve
}

var lensNoteSep = regexp.MustCompile(`^\s*(—|–|-|:)?\s*`)

// codeSpan splits a leading code span from the rest of a line: its run of
// backticks closes at the next run of the same length, as in markdown.
func codeSpan(s string) (inner, rest string, ok bool) {
	n := 0
	for n < len(s) && s[n] == '`' {
		n++
	}
	if n == 0 {
		return "", s, false
	}
	for i := n; i < len(s); {
		if s[i] != '`' {
			i++
			continue
		}
		j := i
		for j < len(s) && s[j] == '`' {
			j++
		}
		if j-i == n {
			return UnwrapCodeSpan(s[:j]), s[j:], true
		}
		i = j
	}
	return "", s, false
}

func ParseLens(source string) *Lens {
	l := &Lens{}
	if m := frontmatterRE.FindStringSubmatchIndex(source); m != nil {
		for _, line := range strings.Split(source[m[2]:m[3]], "\n") {
			if k, v, ok := strings.Cut(line, ":"); ok && strings.TrimSpace(k) == "repository" {
				l.Repository = strings.TrimSpace(v)
			}
		}
		source = source[m[1]:]
	}
	// An item is a bullet at the start of a line. Indented lines after it, and
	// blank lines between them, are its note (lawn). Unindented prose before
	// the first item is the intro, and after it the lens's closing text.
	var intro, closing []string
	nested := map[int][]string{}
	open := false
	for _, line := range strings.Split(source, "\n") {
		t := strings.TrimSpace(line)
		indented := t != "" && (line[0] == ' ' || line[0] == '\t')
		switch {
		case l.Title == "" && strings.HasPrefix(t, "# "):
			l.Title = strings.TrimSpace(t[2:])
		case open && (indented || t == ""):
			nested[len(l.Items)-1] = append(nested[len(l.Items)-1], line)
		case !indented && (strings.HasPrefix(t, "- ") || strings.HasPrefix(t, "* ")):
			if ref, rest, ok := codeSpan(strings.TrimSpace(t[2:])); ok {
				l.Items = append(l.Items, LensItem{Ref: strings.TrimSpace(ref), Note: strings.TrimSpace(lensNoteSep.ReplaceAllString(rest, ""))})
			} else {
				ref, note, _ := strings.Cut(strings.TrimSpace(t[2:]), " — ")
				l.Items = append(l.Items, LensItem{Ref: strings.TrimSpace(ref), Note: strings.TrimSpace(note)})
			}
			open = true
		case l.Title == "":
		case len(l.Items) == 0:
			intro = append(intro, line)
		default:
			open = false
			closing = append(closing, line)
		}
	}
	for i, lines := range nested {
		if n := dedent(lines); n != "" {
			l.Items[i].Note = strings.TrimSpace(l.Items[i].Note + "\n\n" + n)
		}
	}
	l.Intro = strings.TrimSpace(strings.Join(intro, "\n"))
	l.Closing = strings.TrimSpace(strings.Join(closing, "\n"))
	return l
}

// dedent removes the first line's indentation from every line.
func dedent(lines []string) string {
	for len(lines) > 0 && strings.TrimSpace(lines[0]) == "" {
		lines = lines[1:]
	}
	if len(lines) == 0 {
		return ""
	}
	text, first := strings.Join(lines, "\n"), lines[0]
	indent := first[:len(first)-len(strings.TrimLeft(first, " \t"))]
	var out []string
	for _, line := range strings.Split(text, "\n") {
		out = append(out, strings.TrimPrefix(line, indent))
	}
	return strings.TrimSpace(strings.Join(out, "\n"))
}

// FirstCommit is the repository's root commit, which every clone shares, so a
// lens says which repository it's about. With several roots, the oldest.
func FirstCommit(r *Repo) string {
	out, err := r.git("rev-list", "--max-parents=0", "HEAD")
	if err != nil {
		return ""
	}
	lines := strings.Fields(out)
	if len(lines) == 0 {
		return ""
	}
	return lines[len(lines)-1]
}

// openGuess: unanswered, or answered "not tested", so later work might be its test.
func openGuess(e *ResolvedEntry) bool {
	n := len(e.AnsweredBy)
	return e.Kind == "Guess" && (n == 0 || e.AnsweredBy[n-1].Entry.Verdict == "not tested")
}

func short(sha string) string {
	if len(sha) > 7 {
		return sha[:7]
	}
	return sha
}
