package site

import (
	"fmt"
	"regexp"
	"strings"
)

// A Cite is a citation (cretonne): another repository's page or file, and the
// commit it was read at. It points out and never grounds anything here, so
// phoropter doesn't fetch it and gives it no status but whether it names a
// commit.
type Cite struct {
	Written string // as written after `cites:`
	URL     string
	Commit  string // from ` at `<sha>``, or the commit in the URL
}

// citeRE: a code span holding a web address, optionally followed by
// `at` and the commit in a code span.
var citeRE = regexp.MustCompile("^`([^`\\s]+)`(?:\\s+at\\s+`([0-9a-f]{7,40})`)?\\s*$")

// ParseCite reads what follows `cites:`. A value it can't read is kept as
// written, with no URL, and its Problem says why.
func ParseCite(written string) Cite {
	c := Cite{Written: strings.TrimSpace(written)}
	m := citeRE.FindStringSubmatch(c.Written)
	if m == nil {
		return c
	}
	c.URL, c.Commit = m[1], m[2]
	if c.Commit == "" {
		c.Commit = CommitIn(c.URL)
	}
	return c
}

// IsWebAddress: an http or https address, the only thing a citation names.
func IsWebAddress(s string) bool {
	return strings.HasPrefix(s, "https://") || strings.HasPrefix(s, "http://")
}

// Status is external, or no-commit when the citation can change under the
// plan citing it, or unreadable.
func (c Cite) Status() string {
	switch {
	case c.URL == "" || !IsWebAddress(c.URL):
		return "unreadable"
	case c.Commit == "":
		return "no-commit"
	}
	return "external"
}

// Note says the status in words.
func (c Cite) Note() string {
	switch c.Status() {
	case "unreadable":
		return "a citation is a web address in a code span, then `at` and its commit in another: `https://…` at `a1b2c3d`"
	case "no-commit":
		return "it names no commit, so it can change under what cites it: use an address at a commit (GitHub's or Codeberg's, with the full commit), or add `at` and the commit after it"
	}
	return fmt.Sprintf("another repository's, at `%s`; phoropter doesn't fetch it, so nothing here is resolved", shortSHA(c.Commit))
}

// CiteFailing: the citation statuses check fails.
var CiteFailing = map[string]bool{"no-commit": true, "unreadable": true}

func shortSHA(sha string) string {
	if len(sha) > 7 {
		return sha[:7]
	}
	return sha
}

// citesHTML is an entry's citations, after its anchors: a link and its
// commit, as an item named in the profile, never resolved (cretonne).
func citesHTML(cites []Cite) string {
	var out []string
	for _, c := range cites {
		if c.Status() == "unreadable" {
			out = append(out, fmt.Sprintf(`<div class="anchor cite" itemprop="cites" itemscope>
<p class="where"><span class="label">cites</span> <code itemprop="written">%s</code></p>
<p class="note" itemprop="note">%s</p>
</div>`, esc(c.Written), esc(c.Note())))
			continue
		}
		at := ` <span class="note">at no commit</span>`
		if c.Commit != "" {
			at = fmt.Sprintf(` <span class="meta">at <data itemprop="commit" value="%s">%s</data></span>`, esc(c.Commit), esc(shortSHA(c.Commit)))
		}
		out = append(out, fmt.Sprintf(`<div class="anchor cite" itemprop="cites" itemscope>
<p class="where"><span class="label">cites</span> <a itemprop="url" href="%s">%s</a>%s</p>
<p class="note" itemprop="note">%s</p>
</div>`, esc(c.URL), esc(c.URL), at, esc(c.Note())))
	}
	return strings.Join(out, "\n")
}
