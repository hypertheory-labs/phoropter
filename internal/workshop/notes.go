package workshop

// A notes file by the annotating agreement, ported back to Go from phoropter-ui's
// server/notes.ts, which had ported it from the TUI's notes package (dimity). It
// reads a draft's or a lens's markdown only for exact text (a prompt's heading, an
// entry's heading line, a Select's options) and positions. What anything means
// comes from phoropter's page.

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"regexp"
	"strconv"
	"strings"
)

// Heading is a prompt or an entry's heading, as written.
type Heading struct {
	Line    int    // 1-based
	Raw     string // the whole line
	Kind    string // a prompt's keyword, or an entry's kind
	Text    string // what follows the keyword, or the entry's title as written
	Options []string
}

// Source is a draft's or lens's markdown, read for its headings.
type Source struct {
	Text    string
	Prompts []Heading
	Entries []Heading // the `## ` lines outside code fences, in order
}

var (
	promptRE = regexp.MustCompile(`(?i)^#+\s*(Question|Select|Affirm):\s*(.*)$`)
	entryRE  = regexp.MustCompile(`^##\s+([^:]+):\s*(.*)$`)
	optionRE = regexp.MustCompile(`^[-*+]\s+(.*)$`)
	markRE   = regexp.MustCompile("[`*_]")
)

func canonical(kind string) string {
	return strings.ToUpper(kind[:1]) + strings.ToLower(kind[1:])
}

// Plain is text compared the way the page shows it: no backticks or emphasis,
// spaces collapsed.
func Plain(s string) string {
	return strings.Join(strings.Fields(markRE.ReplaceAllString(s, "")), " ")
}

func ParseSource(text string) Source {
	src := Source{Text: text}
	lines := strings.Split(text, "\n")
	fenced := false
	for i, line := range lines {
		if strings.HasPrefix(line, "```") {
			fenced = !fenced
		}
		if fenced {
			continue
		}
		if p := promptRE.FindStringSubmatch(line); p != nil {
			h := Heading{Line: i + 1, Raw: line, Kind: canonical(p[1]), Text: strings.TrimSpace(p[2])}
			if h.Kind == "Select" {
				h.Options = selectOptions(lines, i+1)
			}
			src.Prompts = append(src.Prompts, h)
		} else if strings.HasPrefix(line, "## ") {
			h := Heading{Line: i + 1, Raw: line, Text: line[3:]}
			if e := entryRE.FindStringSubmatch(line); e != nil {
				h.Kind, h.Text = strings.TrimSpace(e[1]), strings.TrimSpace(e[2])
			}
			src.Entries = append(src.Entries, h)
		}
	}
	return src
}

// selectOptions: a Select's options, the first bulleted list in its block.
func selectOptions(lines []string, from int) []string {
	options := []string{}
	for _, line := range lines[from:] {
		if strings.HasPrefix(line, "#") {
			break
		}
		if m := optionRE.FindStringSubmatch(line); m != nil {
			options = append(options, strings.TrimSpace(m[1]))
		} else if len(options) > 0 {
			break
		}
	}
	return options
}

func FindPrompt(src Source, kind, text string) *Heading {
	for i, p := range src.Prompts {
		if strings.EqualFold(p.Kind, kind) && Plain(p.Text) == Plain(text) {
			return &src.Prompts[i]
		}
	}
	return nil
}

// FindEntry is an entry by the kind and title the page shows; nil when none or
// several match.
func FindEntry(src Source, kind, title string) *Heading {
	var found *Heading
	for i, e := range src.Entries {
		if e.Kind == kind && Plain(e.Text) == Plain(title) {
			if found != nil {
				return nil
			}
			found = &src.Entries[i]
		}
	}
	return found
}

// lineOf is where a quote's first line is in the source, or 0.
func lineOf(src Source, quote string) int {
	first, _, _ := strings.Cut(quote, "\n")
	for i, l := range strings.Split(src.Text, "\n") {
		if strings.Contains(l, first) {
			return i + 1
		}
	}
	return 0
}

type Note struct {
	Heading string   // without the `## `
	Body    []string // the lines after the heading
}

type NotesFile struct {
	Preamble []string
	Notes    []Note
}

func ParseNotes(text string) *NotesFile {
	f := &NotesFile{}
	if strings.TrimSpace(text) == "" {
		return f
	}
	fenced := false
	for _, line := range strings.Split(strings.TrimRight(text, "\n"), "\n") {
		if strings.HasPrefix(line, "```") {
			fenced = !fenced
		}
		switch {
		case !fenced && strings.HasPrefix(line, "## "):
			f.Notes = append(f.Notes, Note{Heading: strings.TrimSpace(line[3:]), Body: []string{}})
		case len(f.Notes) == 0:
			f.Preamble = append(f.Preamble, line)
		default:
			n := &f.Notes[len(f.Notes)-1]
			n.Body = append(n.Body, line)
		}
	}
	return f
}

func FormatNotes(f *NotesFile) string {
	var out strings.Builder
	if pre := strings.TrimRight(strings.Join(f.Preamble, "\n"), "\n"); pre != "" {
		out.WriteString(pre + "\n")
	}
	for _, n := range f.Notes {
		out.WriteString("\n## " + n.Heading + "\n")
		if body := strings.TrimRight(strings.Join(n.Body, "\n"), "\n"); body != "" {
			out.WriteString(body + "\n")
		}
	}
	return out.String()
}

// QuoteOf is a note's blockquote, without the `> `, or "".
func QuoteOf(n Note) string {
	var q []string
	for _, l := range n.Body {
		if strings.HasPrefix(l, ">") {
			l = strings.TrimPrefix(l, ">")
			q = append(q, strings.TrimPrefix(l, " "))
		} else if strings.TrimSpace(l) != "" || len(q) > 0 {
			break
		}
	}
	return strings.Join(q, "\n")
}

// CommentOf is a note's own words: its body after the quote.
func CommentOf(n Note) string {
	i := 0
	for i < len(n.Body) && strings.TrimSpace(n.Body[i]) == "" {
		i++
	}
	for i < len(n.Body) && strings.HasPrefix(n.Body[i], ">") {
		i++
	}
	return strings.TrimSpace(strings.Join(n.Body[i:], "\n"))
}

// at is where a note belongs: its prompt's line, its quote's line, 0 for the
// whole document, -1 when unknown.
func at(n Note, src Source) int {
	if m := promptRE.FindStringSubmatch("## " + n.Heading); m != nil {
		for _, p := range src.Prompts {
			if strings.EqualFold(p.Kind, m[1]) && p.Text == strings.TrimSpace(m[2]) {
				return p.Line
			}
		}
		return -1
	}
	q := QuoteOf(n)
	if q == "" {
		return 0
	}
	if l := lineOf(src, q); l > 0 {
		return l
	}
	return -1
}

// put places a note in document order, after every note at or before line.
func put(f *NotesFile, n Note, line int, src Source) {
	idx := 0
	for i, m := range f.Notes {
		if a := at(m, src); a >= 0 && a <= line {
			idx = i + 1
		}
	}
	f.Notes = append(f.Notes[:idx], append([]Note{n}, f.Notes[idx:]...)...)
}

// Answer records an answer, replacing any earlier one.
func (f *NotesFile) Answer(src Source, p *Heading, lines []string) {
	heading := p.Kind + ": " + p.Text
	for i, n := range f.Notes {
		if strings.EqualFold(n.Heading, heading) {
			f.Notes = append(f.Notes[:i], f.Notes[i+1:]...)
			break
		}
	}
	put(f, Note{Heading: heading, Body: lines}, p.Line, src)
}

// Comment adds a note: on an entry, quoting its heading line; without one, on
// the whole document.
func (f *NotesFile) Comment(src Source, entry *Heading, author, text string) {
	if entry == nil {
		put(f, Note{Heading: "— " + author, Body: []string{"", text}}, 0, src)
		return
	}
	put(f, Note{Heading: "L" + strconv.Itoa(entry.Line) + " — " + author, Body: []string{"> " + entry.Raw, "", text}}, entry.Line, src)
}

// Quoted is the lines of the source a note quotes, and where (cheesecloth).
type Quoted struct {
	Line, EndLine int // 1-based
	Quote         []string
}

// Quoted adds a note quoting lines of the source, headed with where they are
// (cheesecloth, for lenses).
func (f *NotesFile) Quoted(src Source, q Quoted, author, text string) {
	where := "L" + strconv.Itoa(q.Line)
	if q.EndLine > q.Line {
		where += "-" + strconv.Itoa(q.EndLine)
	}
	body := make([]string, 0, len(q.Quote)+2)
	for _, l := range q.Quote {
		body = append(body, "> "+l)
	}
	put(f, Note{Heading: where + " — " + author, Body: append(body, "", text)}, q.Line, src)
}

// FindNote is the note with this heading and quote, as the page shows them; -1
// when none or several.
func (f *NotesFile) FindNote(heading, quote string) int {
	found := -1
	for i, n := range f.Notes {
		if n.Heading == strings.TrimSpace(heading) && QuoteOf(n) == strings.TrimSpace(quote) {
			if found >= 0 {
				return -1
			}
			found = i
		}
	}
	return found
}

// EditNote replaces a note's own words, keeping its heading and quote.
func (f *NotesFile) EditNote(i int, text string) {
	n := &f.Notes[i]
	q := QuoteOf(*n)
	if q == "" {
		n.Body = []string{"", text}
		return
	}
	var body []string
	for _, l := range strings.Split(q, "\n") {
		body = append(body, "> "+l)
	}
	n.Body = append(body, "", text)
}

func SHA256Hex(text string) string {
	sum := sha256.Sum256([]byte(text))
	return hex.EncodeToString(sum[:])
}

// SetAnnotates writes the title and `annotates:` line. A draft's (or lens's)
// names the version the notes were written against; with hashed false it names
// only the file, as a landed plan's did.
func (f *NotesFile) SetAnnotates(title, name, draftText string, hashed bool) {
	line := "<!-- annotates: " + name + " -->"
	if hashed {
		line = "<!-- annotates: " + name + " sha256:" + SHA256Hex(strings.TrimSuffix(draftText, "\n"))[:12] + " -->"
	}
	for i, l := range f.Preamble {
		if strings.HasPrefix(l, "<!-- annotates:") {
			f.Preamble[i] = line
			return
		}
	}
	if len(f.Preamble) == 0 {
		f.Preamble = []string{"# Notes on " + title}
	}
	f.Preamble = append(f.Preamble[:1], append([]string{line}, f.Preamble[1:]...)...)
}

// Answer is what the page sends for a prompt: kind is Question, Affirm, Select
// or skip.
type Answer struct {
	Kind   string `json:"kind"`
	Text   string `json:"text,omitempty"`
	Yes    bool   `json:"yes,omitempty"`
	Chosen []int  `json:"chosen,omitempty"`
	Note   string `json:"note,omitempty"`
}

// AnswerLines is what goes under a restated prompt heading.
func AnswerLines(p *Heading, a Answer) ([]string, error) {
	var out []string
	switch a.Kind {
	case "skip":
		out = append(out, "**Skipped.**")
	case "Question":
		if strings.TrimSpace(a.Text) == "" {
			return nil, errors.New("write an answer, or skip it on purpose")
		}
		out = append(out, "**Answer:** "+strings.TrimSpace(a.Text))
	case "Affirm":
		if a.Yes {
			out = append(out, "**Answer:** Yes.")
		} else {
			out = append(out, "**Answer:** No.")
		}
	case "Select":
		for i, o := range p.Options {
			mark := " "
			for _, c := range a.Chosen {
				if c == i {
					mark = "x"
				}
			}
			out = append(out, "- ["+mark+"] "+o)
		}
	default:
		return nil, errors.New("not an answer: " + a.Kind)
	}
	if note := strings.TrimSpace(a.Note); note != "" {
		// Directly under a list, markdown would make it the last option's.
		if a.Kind == "Select" {
			out = append(out, "")
		}
		out = append(out, "**Note:** "+note)
	}
	return out, nil
}
