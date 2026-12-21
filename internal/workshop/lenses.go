package workshop

// Lenses (chiffon): a reader's own subsets of plans in drafts/lenses/<name>.md,
// ported from phoropter-ui's server/lenses.ts. The append is the TUI's (percale,
// lawn); editing writes the whole file, refused when it changed since it was read.

import (
	"errors"
	"math"
	"regexp"
	"sort"
	"strings"
	"unicode"
)

// LensSlug is a lens's file name for the name someone typed, as the TUI makes it.
func LensSlug(name string) string {
	var out strings.Builder
	dash := false
	for _, ch := range strings.ToLower(strings.TrimSpace(name)) {
		if (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') {
			out.WriteRune(ch)
			dash = false
		} else if !dash && out.Len() > 0 {
			out.WriteByte('-')
			dash = true
		}
	}
	return strings.TrimSuffix(out.String(), "-")
}

// Span is a reference in a code span: double backticks when it holds one.
func Span(ref string) string {
	if strings.Contains(ref, "`") {
		return "`` " + ref + " ``"
	}
	return "`" + ref + "`"
}

func isItem(l string) bool {
	return len(l) >= 2 && (l[0] == '-' || l[0] == '*') && l[1] == ' '
}

func indented(l string) bool { return l != "" && (l[0] == ' ' || l[0] == '\t') }

// itemEnd is the end (exclusive) of the item at i: its line and the indented
// lines under it, with trailing blank lines left out.
func itemEnd(lines []string, i int) int {
	end := i + 1
	for j := i + 1; j < len(lines); j++ {
		l := lines[j]
		if l != "" && !indented(l) {
			break
		}
		if strings.TrimSpace(l) != "" {
			end = j + 1
		}
	}
	return end
}

// InsertItem puts a new item right after the last item and the indented lines
// under it, so it never lands below the lens's closing prose (lawn). With no
// items yet, at the end.
func InsertItem(text, item string) string {
	lines := strings.Split(strings.TrimRight(text, "\n"), "\n")
	at := -1
	for i, l := range lines {
		if strings.HasPrefix(l, "- ") || strings.HasPrefix(l, "* ") {
			at = i
		}
	}
	if at < 0 {
		if len(lines) > 0 && strings.TrimSpace(lines[len(lines)-1]) != "" {
			lines = append(lines, "")
		}
		return strings.Join(append(lines, item), "\n") + "\n"
	}
	end := itemEnd(lines, at)
	out := append(append(append([]string{}, lines[:end]...), item), lines[end:]...)
	return strings.Join(out, "\n") + "\n"
}

// NewLens is a new lens: the repository's first commit, so it can travel, and
// its name as its title.
func NewLens(name, firstCommit string) string {
	head := ""
	if len(firstCommit) >= 7 {
		head = "---\nrepository: " + firstCommit[:7] + "\n---\n\n"
	}
	return head + "# " + strings.TrimSpace(name) + "\n\n"
}

// EntryRef is an entry as the page shows it.
type EntryRef struct {
	Kind  string `json:"kind"`
	Title string `json:"title"`
}

// Reference is the reference for an entry or a whole plan, with the entry's
// title as written in the plan's markdown, found from what the page shows.
func Reference(planFile, planText string, entry *EntryRef) (string, error) {
	if entry == nil {
		return planFile, nil
	}
	h := FindEntry(ParseSource(planText), entry.Kind, entry.Title)
	if h == nil {
		return "", errors.New(`Couldn't find one "` + entry.Kind + ": " + entry.Title + `" heading in ` + planFile + ".")
	}
	return planFile + " › " + h.Text, nil
}

// AppendTo adds a reference to a lens's text; false when it's already there.
func AppendTo(text, ref string) (string, bool) {
	if strings.Contains(text, Span(ref)) {
		return "", false
	}
	return InsertItem(text, "- "+Span(ref)), true
}

// ItemReference is an item line's reference as written: its code span's text,
// or else the line's text.
func ItemReference(line string) (string, bool) {
	if !isItem(line) || strings.ContainsAny(line, "\n\r") {
		return "", false
	}
	rest := line[2:]
	if s, ok := codeSpan(rest); ok {
		return strings.TrimSpace(s), true
	}
	return strings.TrimSpace(rest), true
}

// codeSpan is the TS regex /^(`+) ?(.*?) ?\1(?!`)/ by hand, since RE2 has no
// backreferences: an opening run of backticks (backing off to fewer, as the
// regex would), an optional space, the shortest text, an optional space, and
// a closing run as long as the opening one that no backtick follows.
func codeSpan(s string) (string, bool) {
	run := 0
	for run < len(s) && s[run] == '`' {
		run++
	}
	for n := run; n >= 1; n-- {
		ticks := strings.Repeat("`", n)
		closes := func(k int) bool {
			return strings.HasPrefix(s[k:], ticks) && (k+n >= len(s) || s[k+n] != '`')
		}
		for _, space := range []bool{true, false} {
			c := n
			if space {
				if c >= len(s) || s[c] != ' ' {
					continue
				}
				c++
			}
			for k := c; k <= len(s); k++ {
				if k < len(s) && s[k] == ' ' && closes(k+1) {
					return s[c:k], true
				}
				if closes(k) {
					return s[c:k], true
				}
			}
		}
	}
	return "", false
}

// ItemLines is where one item of a lens is (shalloon): its line and the
// indented lines under it, as [start, end) line numbers, found by its
// reference as written and which one it is when the same reference appears
// more than once.
func ItemLines(text, reference string, nth int) (int, int, bool) {
	lines := strings.Split(text, "\n")
	seen := 0
	for i, l := range lines {
		if ref, ok := ItemReference(l); !ok || ref != strings.TrimSpace(reference) {
			continue
		}
		seen++
		if seen-1 < nth {
			continue
		}
		return i, itemEnd(lines, i), true
	}
	return 0, 0, false
}

// tattersall: the paragraphs of a lens's prose, found by counting.

// ProseBlock is a run of prose lines, [Start, End), 0-based.
type ProseBlock struct {
	Section    string // "intro" or "closing"
	Start, End int
}

var titleRE = regexp.MustCompile(`^#\s`)

// ProseBlocks are the prose blocks of a lens, in order: runs of lines between
// blank lines, a fenced block kept whole, in the intro (after the title, before
// the first item) or the closing (after the items). With no items, all the
// prose is the intro, as phoropter has it.
func ProseBlocks(text string) []ProseBlock {
	lines := strings.Split(text, "\n")
	i := 0
	if lines[0] == "---" {
		i = len(lines)
		for j := 1; j < len(lines); j++ {
			if lines[j] == "---" {
				i = j + 1
				break
			}
		}
	}
	out := []ProseBlock{}
	section := "intro"
	for i < len(lines) {
		l := lines[i]
		if strings.TrimSpace(l) == "" {
			i++
			continue
		}
		if titleRE.MatchString(l) && section == "intro" && len(out) == 0 {
			i++
			continue
		}
		if isItem(l) {
			section = "closing"
			i++
			for i < len(lines) && (lines[i] == "" || indented(lines[i]) || isItem(lines[i])) {
				// A blank line ends the list only when prose (not an item or its notes) follows.
				if lines[i] == "" {
					j := i
					for j < len(lines) && lines[j] == "" {
						j++
					}
					if j >= len(lines) || !(indented(lines[j]) || isItem(lines[j])) {
						break
					}
				}
				i++
			}
			continue
		}
		start := i
		if strings.HasPrefix(l, "```") || strings.HasPrefix(l, "~~~") {
			fence := l[:3]
			i++
			for i < len(lines) && !strings.HasPrefix(lines[i], fence) {
				i++
			}
			i++
		} else {
			for i < len(lines) && strings.TrimSpace(lines[i]) != "" && !isItem(lines[i]) {
				i++
			}
		}
		out = append(out, ProseBlock{Section: section, Start: start, End: min(i, len(lines))})
	}
	return out
}

// FirstWords is letters and digits only, for checking a paragraph starts as
// the page showed it.
func FirstWords(s string) string {
	var out []rune
	for _, r := range strings.ToLower(s) {
		if unicode.IsLetter(r) || unicode.IsNumber(r) {
			out = append(out, r)
			if len(out) == 24 {
				break
			}
		}
	}
	return string(out)
}

// cheesecloth: where a note on a lens belongs, and what it quotes.

// Place is an item, by its reference and which one it is, or a paragraph, by
// its section and index (and, from the page, how it starts).
type Place struct {
	Kind      string  `json:"kind"` // "item" or "paragraph"
	Reference string  `json:"reference,omitempty"`
	Nth       int     `json:"nth"`
	Section   string  `json:"section,omitempty"`
	Index     int     `json:"index"`
	Starts    *string `json:"starts,omitempty"`
}

// MarshalJSON writes only the fields of the place's kind, as the TS union did.
func (p Place) MarshalJSON() ([]byte, error) {
	if p.Kind == "item" {
		return jsonMarshal(map[string]any{"kind": "item", "reference": p.Reference, "nth": p.Nth})
	}
	m := map[string]any{"kind": "paragraph", "section": p.Section, "index": p.Index}
	if p.Starts != nil {
		m["starts"] = *p.Starts
	}
	return jsonMarshal(m)
}

type placed struct {
	Place      Place
	Start, End int
}

// LensPlaces is every item and paragraph of a lens, with its lines as
// [start, end), 0-based.
func LensPlaces(text string) []placed {
	var out []placed
	seen := map[string]int{}
	for i, line := range strings.Split(text, "\n") {
		ref, ok := ItemReference(line)
		if !ok {
			continue
		}
		nth := seen[ref]
		seen[ref] = nth + 1
		if s, e, ok := ItemLines(text, ref, nth); ok && s == i {
			out = append(out, placed{Place{Kind: "item", Reference: ref, Nth: nth}, s, e})
		}
	}
	counts := map[string]int{}
	for _, b := range ProseBlocks(text) {
		out = append(out, placed{Place{Kind: "paragraph", Section: b.Section, Index: counts[b.Section]}, b.Start, b.End})
		counts[b.Section]++
	}
	sort.SliceStable(out, func(a, b int) bool { return out[a].Start < out[b].Start })
	return out
}

// QuoteFor is what a note on a place quotes, and its first line (1-based): an
// item's own line, or a paragraph whole, its first and last lines with …
// between when it's longer than three. False when the place isn't there, or a
// paragraph doesn't start as the page said.
func QuoteFor(text string, place Place) (Quoted, bool) {
	lines := strings.Split(text, "\n")
	if place.Kind == "item" {
		s, _, ok := ItemLines(text, place.Reference, place.Nth)
		if !ok {
			return Quoted{}, false
		}
		return Quoted{Line: s + 1, EndLine: s + 1, Quote: []string{lines[s]}}, true
	}
	var b *ProseBlock
	n := 0
	for _, pb := range ProseBlocks(text) {
		if pb.Section == place.Section {
			if n == place.Index {
				b = &pb
				break
			}
			n++
		}
	}
	if b == nil || place.Index < 0 {
		return Quoted{}, false
	}
	body := lines[b.Start:b.End]
	if place.Starts != nil {
		said := FirstWords(*place.Starts)
		if said == "" || !strings.HasPrefix(FirstWords(strings.Join(body, " ")), said) {
			return Quoted{}, false
		}
	}
	quote := body
	if len(body) > 3 {
		quote = []string{body[0], "…", body[len(body)-1]}
	}
	return Quoted{Line: b.Start + 1, EndLine: b.End, Quote: quote}, true
}

// PlaceOf is which place a note's quote is at: by its heading's line (1-based,
// 0 for none) when that still holds it, else by its first line.
func PlaceOf(text, quote string, headingLine int) *Place {
	first, _, _ := strings.Cut(quote, "\n")
	if first == "" {
		return nil
	}
	lines := strings.Split(text, "\n")
	i := -1
	if headingLine > 0 && headingLine <= len(lines) && lines[headingLine-1] == first {
		i = headingLine - 1
	}
	if i < 0 {
		for j, l := range lines {
			if l == first {
				i = j
				break
			}
		}
	}
	if i < 0 {
		for j, l := range lines {
			if strings.Contains(l, first) {
				i = j
				break
			}
		}
	}
	if i < 0 {
		return nil
	}
	for _, p := range LensPlaces(text) {
		if p.Start <= i && i < p.End {
			return &p.Place
		}
	}
	return nil
}

// DropLensAsk is a whole-lens note asking for it to be dropped, carried out
// between sessions (fustian).
const DropLensAsk = "Drop this lens."

// matelasse: a lens, parsed from its file.

type LensItemText struct {
	Reference string `json:"reference"` // as written
	Nth       int    `json:"nth"`       // which one of it this is, as a note's place counts
	Line      int    `json:"line"`      // 1-based
	Note      string `json:"note"`      // the indented lines under it, dedented: markdown
	IsNew     bool   `json:"isNew"`     // "(new)" after its reference: a view not taken yet
}

type LensText struct {
	Title      string         `json:"title"`
	Repository string         `json:"repository,omitempty"`
	Intro      []string       `json:"intro"` // each paragraph's markdown, the blocks a note's place counts
	Items      []LensItemText `json:"items"`
	Closing    []string       `json:"closing"`
}

func dedent(lines []string) string {
	cut := math.MaxInt
	for _, l := range lines {
		if strings.TrimSpace(l) == "" {
			continue
		}
		cut = min(cut, len(l)-len(strings.TrimLeft(l, " \t")))
	}
	if cut == math.MaxInt {
		cut = 0
	}
	out := make([]string, len(lines))
	for i, l := range lines {
		if len(l) >= cut {
			out[i] = l[cut:]
		}
	}
	return strings.TrimSpace(strings.Join(out, "\n"))
}

var (
	repositoryRE = regexp.MustCompile(`^repository:\s*(\S+)`)
	titlePrefRE  = regexp.MustCompile(`^#\s+`)
	// The TS had /^[-*] (`+).*?\1\s*\(new\)/; any closing run that matches it
	// ends in one backtick that matches this, so the backreference isn't needed.
	isNewRE = regexp.MustCompile("^[-*] `.*`\\s*\\(new\\)")
)

func ParseLens(text string) LensText {
	lines := strings.Split(text, "\n")
	lens := LensText{Intro: []string{}, Items: []LensItemText{}, Closing: []string{}}
	if lines[0] == "---" {
		for _, l := range lines[1:] {
			if l == "---" {
				break
			}
			if m := repositoryRE.FindStringSubmatch(l); m != nil {
				lens.Repository = m[1]
			}
		}
	}
	for _, l := range lines {
		if titleRE.MatchString(l) {
			lens.Title = strings.TrimSpace(titlePrefRE.ReplaceAllString(l, ""))
			break
		}
	}
	for _, p := range LensPlaces(text) {
		if p.Place.Kind != "item" {
			continue
		}
		lens.Items = append(lens.Items, LensItemText{
			Reference: p.Place.Reference,
			Nth:       p.Place.Nth,
			Line:      p.Start + 1,
			Note:      dedent(lines[p.Start+1 : p.End]),
			IsNew:     isNewRE.MatchString(lines[p.Start]),
		})
	}
	for _, b := range ProseBlocks(text) {
		block := strings.Join(lines[b.Start:b.End], "\n")
		if b.Section == "intro" {
			lens.Intro = append(lens.Intro, block)
		} else {
			lens.Closing = append(lens.Closing, block)
		}
	}
	return lens
}
