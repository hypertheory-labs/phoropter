package site

import (
	"bytes"
	"encoding/json"
	"fmt"
	"path"
	"regexp"
	"strings"
)

// A file anchor narrowed with › (crepe): a heading path in markdown, a key
// path in JSON. The section it names is where a quote is searched, and a path
// that names nothing is no-path, so a misspelled heading no longer looks like
// a right one.

// Section is the lines a path names, 1-based and inclusive, and how many
// places in the file matched it. The first match is the one used.
type Section struct {
	Start, End int
	Matches    int
}

var (
	atxRE     = regexp.MustCompile(`^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$`)
	closingRE = regexp.MustCompile(`[ \t]+#+$`)
	linkRE    = regexp.MustCompile(`!?\[([^\]]*)\]\([^)]*\)`)
)

// FindSection gives the section a path names in a file's text. ok is false
// when phoropter doesn't read paths in this kind of file; then the reason says
// why.
func FindSection(file, text string, parts []string) (sec Section, ok bool, reason string) {
	switch strings.ToLower(path.Ext(file)) {
	case ".md", ".markdown":
		return headingSection(text, parts), true, ""
	case ".json":
		return keySection(text, parts), true, ""
	}
	return Section{}, false, "a › path narrows only markdown headings and JSON keys"
}

type heading struct {
	level, line int
	text        string
}

func headings(lines []string) []heading {
	var out []heading
	fence := ""
	for i, l := range lines {
		if m := fenceRE.FindStringSubmatch(l); m != nil {
			marker := m[1][:3]
			if fence == "" {
				fence = marker
			} else if strings.HasPrefix(strings.TrimSpace(l), fence) {
				fence = ""
			}
			continue
		}
		if fence != "" {
			continue
		}
		if m := atxRE.FindStringSubmatch(l); m != nil {
			out = append(out, heading{level: len(m[1]), line: i + 1, text: closingRE.ReplaceAllString(m[2], "")})
		}
	}
	return out
}

// plainHeading is a heading's text with inline formatting removed: links keep
// their text, and emphasis and code marks go.
func plainHeading(s string) string {
	s = linkRE.ReplaceAllString(s, "$1")
	s = strings.NewReplacer("`", "", "**", "", "__", "", "*", "", "_", "").Replace(s)
	return strings.Join(strings.Fields(s), " ")
}

// sameHeading: a part names a heading when they're equal trimmed, as written
// or with formatting removed. Case is exact; a heading is a name.
func sameHeading(part, h string) bool {
	part, h = strings.TrimSpace(part), strings.TrimSpace(h)
	return part == h || plainHeading(part) == plainHeading(h)
}

// headingSection: the last part names a heading, and the parts before it name
// some of its ancestors, in order, with levels skipped as the writer likes.
func headingSection(text string, parts []string) Section {
	lines := strings.Split(text, "\n")
	hs := headings(lines)
	var sec Section
	var stack []heading
	for i, h := range hs {
		for len(stack) > 0 && stack[len(stack)-1].level >= h.level {
			stack = stack[:len(stack)-1]
		}
		if sameHeading(parts[len(parts)-1], h.text) && ancestorsMatch(stack, parts[:len(parts)-1]) {
			sec.Matches++
			if sec.Matches == 1 {
				end := len(lines)
				for _, next := range hs[i+1:] {
					if next.level <= h.level {
						end = next.line - 1
						break
					}
				}
				for end > h.line && strings.TrimSpace(lines[end-1]) == "" {
					end--
				}
				sec.Start, sec.End = h.line, end
			}
		}
		stack = append(stack, h)
	}
	return sec
}

func ancestorsMatch(stack []heading, parts []string) bool {
	i := 0
	for _, h := range stack {
		if i < len(parts) && sameHeading(parts[i], h.text) {
			i++
		}
	}
	return i == len(parts)
}

// keySection: JSON keys from the top, no skipping. The section runs from the
// line of the last key to the line where its value ends.
func keySection(text string, parts []string) Section {
	dec := json.NewDecoder(strings.NewReader(text))
	lineAt := func(offset int64) int { return bytes.Count([]byte(text[:offset]), []byte("\n")) + 1 }
	var sec Section
	var walk func(depth int) error
	walk = func(depth int) error {
		tok, err := dec.Token()
		if err != nil {
			return err
		}
		d, isDelim := tok.(json.Delim)
		if !isDelim || (d != '{' && d != '[') {
			return nil
		}
		for dec.More() {
			matched := false
			var keyLine int
			if d == '{' {
				before := dec.InputOffset()
				k, err := dec.Token()
				if err != nil {
					return err
				}
				key, _ := k.(string)
				// The key starts after the comma and whitespace before it.
				at := before + int64(strings.Index(text[before:], `"`))
				keyLine = lineAt(at)
				matched = depth < len(parts) && key == strings.TrimSpace(parts[depth])
			}
			if matched && depth == len(parts)-1 {
				if err := walk(depth + 1); err != nil {
					return err
				}
				sec.Matches++
				if sec.Matches == 1 {
					sec.Start, sec.End = keyLine, lineAt(dec.InputOffset())
				}
				continue
			}
			if matched {
				if err := walk(depth + 1); err != nil {
					return err
				}
				continue
			}
			if err := skip(dec); err != nil {
				return err
			}
		}
		_, err = dec.Token()
		return err
	}
	if err := walk(0); err != nil {
		return Section{}
	}
	return sec
}

// skip reads one value, whatever its shape.
func skip(dec *json.Decoder) error {
	tok, err := dec.Token()
	if err != nil {
		return err
	}
	if d, ok := tok.(json.Delim); ok && (d == '{' || d == '[') {
		for dec.More() {
			if d == '{' {
				if _, err := dec.Token(); err != nil {
					return err
				}
			}
			if err := skip(dec); err != nil {
				return err
			}
		}
		_, err = dec.Token()
	}
	return err
}

// pathText is a path as a reader wrote it, for notes.
func pathText(parts []string) string {
	return strings.Join(parts, " › ")
}

func sectionNote(sec Section, parts []string) string {
	where := fmt.Sprintf("lines %d–%d", sec.Start, sec.End)
	if sec.Start == sec.End {
		where = fmt.Sprintf("line %d", sec.Start)
	}
	if sec.Matches > 1 {
		return fmt.Sprintf("`%s` matches %d times; the first, at %s", pathText(parts), sec.Matches, where)
	}
	return fmt.Sprintf("`%s` at %s", pathText(parts), where)
}
