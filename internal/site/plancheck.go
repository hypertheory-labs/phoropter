package site

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// `phoropter check <file>` (crepe): each anchor in a draft, an as-built or a
// plan, read from the working tree, resolved where its page would resolve it,
// so an agent can tell whether what it wrote holds up without reading HTML.

// Failing is the statuses that say the plan names something that isn't
// there. no-index isn't one: it's this machine, not the plan.
var Failing = map[string]bool{"not-found": true, "no-file": true, "no-path": true, "no-symbol": true, "no-entry": true, "no-plan": true}

type CheckedAnchor struct {
	Entry   *ResolvedEntry
	Anchor  *ResolvedAnchor
	Status  string
	Note    string
	Already []PlaceRef // for a draft: the landed entries at the same place
	Touches []Touch    // for a draft: the snapshots the anchor reaches (cheviot)
}

type Checked struct {
	File    string // repository-relative, as given
	Kind    string // draft, as-built, or plan
	At      Commit
	AtWhy   string // why that commit: HEAD, its head:, its base:
	Name    string // for a plan whose name another plan has: what that means (kersey)
	Anchors []CheckedAnchor
}

func (c *Checked) Failed() int {
	n := 0
	for _, a := range c.Anchors {
		if Failing[a.Status] {
			n++
		}
	}
	return n
}

// DocKind says what a markdown file is to phoropter, by its path alone.
func DocKind(rel string) string {
	rel = filepath.ToSlash(rel)
	switch {
	case strings.HasPrefix(rel, DraftsDir+"/") && strings.HasSuffix(rel, ".draft.md"):
		return "draft"
	case strings.HasPrefix(rel, "plans/") && strings.HasSuffix(rel, ".as-built.md"):
		return "as-built"
	case strings.HasPrefix(rel, "plans/") && strings.HasSuffix(rel, ".md") && !strings.HasSuffix(rel, ".notes.md"):
		return "plan"
	case snapshotFileRE.MatchString(rel):
		return "snapshot"
	case strings.HasPrefix(rel, LensDir+"/") && strings.HasSuffix(rel, ".md") && !strings.Contains(strings.TrimPrefix(rel, LensDir+"/"), "/"):
		return "lens"
	}
	return ""
}

// CheckDoc resolves every anchor in one file of the working tree. A draft's
// anchors resolve at HEAD, as its page shows them; an as-built's at its
// head:; a plan's at its base:.
func CheckDoc(s *Site, dir, rel string) (*Checked, error) {
	rel = filepath.ToSlash(rel)
	kind := DocKind(rel)
	if kind == "" {
		return nil, fmt.Errorf("%s isn't a plan, an as-built, a draft, a snapshot or a lens: check reads plans/*.md, drafts/*.draft.md, snapshots/*.md and drafts/lenses/*.md", rel)
	}
	b, err := os.ReadFile(filepath.Join(dir, rel))
	if err != nil {
		return nil, err
	}
	cx := s.Context
	if kind == "snapshot" || kind == "lens" {
		return checkItems(s, rel, kind, string(b)), nil
	}
	doc := ParsePlan(string(b))
	out := &Checked{File: rel, Kind: kind, At: cx.Generated, AtWhy: "HEAD"}
	field := map[string]string{"plan": "base", "as-built": "head"}[kind]
	if field != "" {
		text, has := doc.FM(field)
		c, written := commitOf(cx.Repo, text, has, field)
		if c != nil {
			out.At, out.AtWhy = *c, "its "+field+":"
		} else {
			// A first plan's base can be "none, a new repo": HEAD is the nearest
			// thing to check against, and the report says so.
			out.AtWhy = fmt.Sprintf("HEAD, since its %s: is %q, which isn't a commit here", field, written)
		}
	}
	p := &Plan{Doc: Doc{File: rel, Doc: doc}, Name: strings.TrimSuffix(filepath.Base(rel), ".md")}
	if kind == "plan" {
		out.Name = nameTaken(s, rel)
	}
	for _, e := range doc.Entries {
		p.Doc.Entries = append(p.Doc.Entries, &ResolvedEntry{Entry: e})
	}
	packages := PackagesOf(cx, []*Doc{&p.Doc})
	ResolveEntries(cx, p, &p.Doc, []Commit{out.At}, packages, false)
	for _, e := range p.Doc.Entries {
		for _, ra := range e.Resolved {
			ca := CheckedAnchor{Entry: e, Anchor: ra}
			switch {
			case ra.Anchor.IsNew:
				ca.Status, ca.Note = "new", "made by the work, so there is nothing to resolve"
			case len(ra.Views) > 0:
				v := ra.Views[len(ra.Views)-1]
				ca.Status, ca.Note = v.Status, v.Note
				if v.Status == "no-index" {
					ca.Note += "; phoropter doctor says what this machine is missing"
				}
			case ra.Plan != nil:
				ca.Status, ca.Note = "found", "the plan is here"
			default:
				ca.Status, ca.Note = "not-read", ra.Note
			}
			if kind == "draft" {
				ca.Already = AlreadyHere(ra)
				ca.Touches = SnapshotsTouched(s, ra)
			}
			out.Anchors = append(out.Anchors, ca)
		}
	}
	return out, nil
}

// checkItems checks a snapshot's or a lens's references at HEAD (tabby), each
// as an anchor would resolve. A lens names only plans and entries, so code in
// one is no-plan.
func checkItems(s *Site, rel, kind, text string) *Checked {
	cx := s.Context
	out := &Checked{File: rel, Kind: kind, At: cx.Generated, AtWhy: "HEAD"}
	var refs []string
	var anchors []Anchor
	if kind == "snapshot" {
		for _, it := range ParseSnapshot(text).Items {
			refs = append(refs, it.Ref)
			anchors = append(anchors, Anchor{Quote: it.Quote, HasQuote: it.HasQuote})
		}
	} else {
		for _, it := range ParseLens(text).Items {
			refs = append(refs, it.Ref)
			anchors = append(anchors, Anchor{})
		}
	}
	// A reference whose code span is followed at once by more text was cut
	// short by a backtick in it, the commonest way one fails.
	var broken []bool
	for _, line := range strings.Split(text, "\n") {
		t := strings.TrimSpace(line)
		if line == "" || line[0] == ' ' || line[0] == '\t' || !(strings.HasPrefix(t, "- ") || strings.HasPrefix(t, "* ")) {
			continue
		}
		_, rest, ok := codeSpan(strings.TrimSpace(t[2:]))
		broken = append(broken, ok && rest != "" && rest[0] != ' ')
	}
	for len(broken) < len(refs) {
		broken = append(broken, false)
	}
	p := itemDoc(cx, rel, refs, anchors)
	for _, e := range p.Doc.Entries {
		ra := e.Resolved[0]
		ca := CheckedAnchor{Entry: e, Anchor: ra}
		switch {
		case broken[len(out.Anchors)]:
			ca.Status, ca.Note = "no-entry", "the reference stops at a backtick in the title: wrap one whose title has backticks in a double-backtick span, `` like this ``"
		case kind == "lens" && ra.Entry == nil && ra.Plan == nil && ra.Target.Kind != TPlan:
			ca.Status, ca.Note = "no-plan", "a lens names plans and their entries, and this isn't a plan on this site"
		case len(ra.Views) > 0:
			v := ra.Views[len(ra.Views)-1]
			ca.Status, ca.Note = v.Status, v.Note
		case ra.Plan != nil:
			ca.Status, ca.Note = "found", "the plan is here"
		default:
			ca.Status, ca.Note = "not-read", ra.Note
		}
		out.Anchors = append(out.Anchors, ca)
	}
	return out
}

// nameTaken says, for a plan file, which other plans already have its name
// and what that does to its page; "" when the name is its own. A committed
// plan keeps working with a shared name, so this never fails a check.
func nameTaken(s *Site, rel string) string {
	name := datePrefixRE.ReplaceAllString(strings.TrimSuffix(filepath.Base(rel), ".md"), "")
	var others []string
	var mine *Plan
	for _, q := range s.Plans {
		switch {
		case q.File == rel:
			mine = q
		case q.Name == name:
			others = append(others, q.File)
		}
	}
	if len(others) == 0 {
		return ""
	}
	taken := fmt.Sprintf("The name %s is also %s's.", name, strings.Join(others, "'s and "))
	if mine != nil && mine.Href == "plans/"+Slugify(name)+"/" {
		return taken + " Its page is " + mine.Href + ", since it came first."
	}
	if mine != nil {
		return taken + " Its page is " + mine.Href + ", since the first plan with a name keeps plans/" + Slugify(name) + "/."
	}
	return taken + " Names are unique: choose another before committing. Committed as it is, its page would be plans/" + Slugify(strings.TrimSuffix(filepath.Base(rel), ".md")) + "/."
}

// AlreadyHere is the landed entries at an anchor's place, in the order a
// drafter most needs them: an open guess, then declines, then decisions, then
// the rest (poplin).
func AlreadyHere(ra *ResolvedAnchor) []PlaceRef {
	if ra.Place == nil {
		return nil
	}
	rank := func(e *ResolvedEntry) int {
		switch e.Kind {
		case "Guess":
			if n := len(e.AnsweredBy); n == 0 || e.AnsweredBy[n-1].Entry.Verdict == "not tested" {
				return 0
			}
			return 3
		case "Decline":
			return 1
		case "Decision":
			return 2
		}
		return 3
	}
	var refs []PlaceRef
	seen := map[*ResolvedEntry]bool{}
	for _, r := range ra.Place.Refs {
		if !seen[r.Entry] {
			seen[r.Entry] = true
			refs = append(refs, r)
		}
	}
	sort.SliceStable(refs, func(i, j int) bool { return rank(refs[i].Entry) < rank(refs[j].Entry) })
	return refs
}

// Report is the check as text: one line per anchor, its status, entry and
// where:, then its note, and for a draft what's already been said there.
func (c *Checked) Report() string {
	var b strings.Builder
	article := "a"
	if c.Kind == "snapshot" || c.Kind == "lens" {
		fmt.Fprintf(&b, "%s, a %s, its references at %s (%s)\n", c.File, c.Kind, c.At.Short, c.AtWhy)
		c.items(&b)
		return b.String()
	}
	if c.Kind == "as-built" {
		article = "an"
	}
	fmt.Fprintf(&b, "%s, %s %s, its anchors at %s (%s)\n", c.File, article, c.Kind, c.At.Short, c.AtWhy)
	if c.Name != "" {
		b.WriteString(c.Name + "\n")
	}
	if len(c.Anchors) == 0 {
		b.WriteString("\nIt has no anchors.\n")
		return b.String()
	}
	width := 0
	for _, a := range c.Anchors {
		width = max(width, len(a.Status))
	}
	var last *ResolvedEntry
	for _, a := range c.Anchors {
		if a.Entry != last {
			fmt.Fprintf(&b, "\n%s: %s\n", a.Entry.Kind, a.Entry.Title)
			last = a.Entry
		}
		fmt.Fprintf(&b, "  %-*s  %s\n", width, a.Status, wrapSpan(a.Anchor.Anchor.Where))
		if a.Note != "" {
			fmt.Fprintf(&b, "  %-*s  %s\n", width, "", a.Note)
		}
		for _, r := range a.Already {
			fmt.Fprintf(&b, "  %-*s  already here: %s, %s\n", width, "", strings.ToLower(r.Entry.Kind), wrapSpan(r.Doc.File+" › "+r.Entry.Title))
		}
		for _, t := range a.Touches {
			view := "no view"
			if t.Snapshot.View != "" {
				view = firstSentence(t.Snapshot.View)
			}
			fmt.Fprintf(&b, "  %-*s  a snapshot rests on this: %s (%s, %s%s): %s\n", width, "", t.Snapshot.Title, t.Snapshot.File, t.Why(), behind(t.Snapshot), view)
		}
	}
	if n := c.Failed(); n > 0 {
		fmt.Fprintf(&b, "\n%d of %d anchors name something that isn't there.\n", n, len(c.Anchors))
	} else {
		fmt.Fprintf(&b, "\nEvery anchor resolved (%d).\n", len(c.Anchors))
	}
	return b.String()
}

func (c *Checked) items(b *strings.Builder) {
	if len(c.Anchors) == 0 {
		b.WriteString("\nIt has no references.\n")
		return
	}
	width := 0
	for _, a := range c.Anchors {
		width = max(width, len(a.Status))
	}
	b.WriteString("\n")
	for _, a := range c.Anchors {
		fmt.Fprintf(b, "%3s. %-*s  %s\n", a.Entry.Title, width, a.Status, wrapSpan(a.Anchor.Anchor.Where))
		if a.Note != "" {
			fmt.Fprintf(b, "     %-*s  %s\n", width, "", a.Note)
		}
	}
	if n := c.Failed(); n > 0 {
		fmt.Fprintf(b, "\n%d of %d references name something that isn't there.\n", n, len(c.Anchors))
	} else {
		fmt.Fprintf(b, "\nEvery reference resolved (%d).\n", len(c.Anchors))
	}
}

// PageOf is the page a file has on the site: the draft's, a plan's, an
// as-built's, or, for a landed plan's notes, the plan's (crepe). ok is false
// when the file has no page, and why says so.
func PageOf(s *Site, rel string) (href string, ok bool, why string) {
	rel = filepath.ToSlash(rel)
	if rel == DraftFile {
		return "draft/", true, ""
	}
	for _, p := range s.Plans {
		if p.File == rel || PlanNotesFile(p) == rel {
			return p.Href, true, ""
		}
		if p.AsBuilt != nil && p.AsBuilt.File == rel {
			return p.AsBuilt.Href, true, ""
		}
	}
	if DocKind(rel) == "plan" || DocKind(rel) == "as-built" {
		return "", false, fmt.Sprintf("%s isn't committed at %s, so it has no page yet; phoropter check %s reads it from the working tree", rel, s.Generated.Short, rel)
	}
	return "", false, fmt.Sprintf("%s has no page of its own: pages are for plans, as-builts, the draft and a plan's notes", rel)
}

// behind says where a view was taken and how many entries have landed since
// that touch it (grenadine), for check's line about a draft's anchor.
func behind(sn *Snapshot) string {
	if sn.AtCommit == nil {
		return ""
	}
	n := fmt.Sprintf("%d entries", len(sn.Since))
	if len(sn.Since) == 1 {
		n = "1 entry"
	}
	return fmt.Sprintf("; taken at `%s`, %s since", sn.AtCommit.Short, n)
}
