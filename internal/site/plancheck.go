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
// uncommitted isn't one either (mohair): a snapshot citing a file in the
// working tree that isn't at HEAD yet, to be committed with it.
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
	NotView string   // for a snapshot whose first paragraph isn't a view: its start (mohair)
	Links   []string // for a published file: links that leave published/ (percaline)
}

func (c *Checked) Failed() int {
	n := 0
	if c.NotView != "" {
		n++
	}
	n += len(c.Links)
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
	case strings.HasPrefix(rel, PublishedDir+"/"):
		return "published"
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
		return nil, fmt.Errorf("%s isn't a plan, an as-built, a draft, a snapshot or published: check reads plans/*.md, drafts/*.draft.md, snapshots/*.md and anything under published/", rel)
	}
	b, err := os.ReadFile(filepath.Join(dir, rel))
	if err != nil {
		return nil, err
	}
	cx := s.Context
	if kind == "snapshot" {
		return checkItems(s, dir, rel, kind, string(b)), nil
	}
	if kind == "published" {
		out := &Checked{File: rel, Kind: kind, At: cx.Generated, AtWhy: "the working tree"}
		if strings.HasSuffix(rel, ".md") {
			out.Links = danglingLinks(rel, string(b))
		}
		return out, nil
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

// checkItems checks a snapshot's references at HEAD (tabby), each as an
// anchor would resolve. A file that isn't at HEAD but is in the working tree
// is uncommitted, not missing, and a snapshot without a view fails (mohair).
func checkItems(s *Site, dir, rel, kind, text string) *Checked {
	cx := s.Context
	out := &Checked{File: rel, Kind: kind, At: cx.Generated, AtWhy: "HEAD"}
	sn := ParseSnapshot(text)
	if sn.ViewSource == "" && sn.View == "" {
		first, _, _ := strings.Cut(strings.TrimSpace(ParseLens(text).Intro), "\n")
		if first == "" {
			first = "(nothing between the title and the evidence)"
		} else if r := []rune(first); len(r) > 60 {
			first = string(r[:60]) + "…"
		}
		out.NotView = first
	}
	var refs []string
	var anchors []Anchor
	for _, it := range sn.Items {
		refs = append(refs, it.Ref)
		anchors = append(anchors, Anchor{Quote: it.Quote, HasQuote: it.HasQuote})
	}
	// A reference whose code span is followed at once by more text was cut
	// short by a backtick in it, the commonest way one fails.
	var broken []string
	for _, line := range strings.Split(text, "\n") {
		t := strings.TrimSpace(line)
		if line == "" || line[0] == ' ' || line[0] == '\t' || !(strings.HasPrefix(t, "- ") || strings.HasPrefix(t, "* ")) {
			continue
		}
		item := strings.TrimSpace(t[2:])
		_, rest, ok := codeSpan(item)
		if ok && rest != "" && rest[0] != ' ' {
			broken = append(broken, item)
		} else {
			broken = append(broken, "")
		}
	}
	for len(broken) < len(refs) {
		broken = append(broken, "")
	}
	p := itemDoc(cx, rel, refs, anchors)
	for _, e := range p.Doc.Entries {
		ra := e.Resolved[0]
		ca := CheckedAnchor{Entry: e, Anchor: ra}
		switch {
		case broken[len(out.Anchors)] != "":
			ca.Status, ca.Note = "no-entry", "the reference stops at a backtick in the title: wrap one whose title has backticks in a double-backtick span, `` like this ``"
			if fixed := unbreak(cx, rel, broken[len(out.Anchors)]); fixed != "" {
				ca.Note = "the reference stops at a backtick in the title; in a double-backtick span it resolves:\n- " + fixed
			}
		case len(ra.Views) > 0:
			v := ra.Views[len(ra.Views)-1]
			ca.Status, ca.Note = v.Status, v.Note
			if v.Status == "no-file" && v.File != "" {
				if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(v.File))); err == nil {
					ca.Status = "uncommitted"
					ca.Note = fmt.Sprintf("`%s` is in the working tree, not at HEAD: commit it with this view. Its quote or path isn't checked until then.", v.File)
				}
			}
		case ra.Plan != nil:
			ca.Status, ca.Note = "found", "the plan is here"
		default:
			ca.Status, ca.Note = "not-read", ra.Note
		}
		out.Anchors = append(out.Anchors, ca)
	}
	return out
}

// unbreak tries each later backtick on a cut-short reference's line as its
// span's real end. When exactly one gives a reference that resolves, it's
// the line rewritten in a double-backtick span; otherwise "" (mohair).
func unbreak(cx *Context, rel, item string) string {
	var fixes []string
	for j := 2; j < len(item); j++ {
		if item[j] != '`' || item[j-1] == '`' || (j+1 < len(item) && item[j+1] == '`') {
			continue
		}
		if j+1 < len(item) && item[j+1] != ' ' {
			continue
		}
		ref := item[1:j]
		p := itemDoc(cx, rel, []string{ref}, []Anchor{{}})
		ra := p.Doc.Entries[0].Resolved[0]
		ok := ra.Plan != nil && len(ra.Views) == 0
		if len(ra.Views) > 0 {
			st := ra.Views[len(ra.Views)-1].Status
			ok = !Failing[st] && st != ""
		}
		if ok {
			fixes = append(fixes, "`` "+ref+" ``"+item[j+1:])
		}
	}
	if len(fixes) == 1 {
		return fixes[0]
	}
	return ""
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
	if c.Kind == "published" {
		fmt.Fprintf(&b, "%s, published: product promised to others, read from the working tree\n", c.File)
		switch {
		case !strings.HasSuffix(c.File, ".md"):
			b.WriteString("\nIt isn't markdown, so there are no links to check.\n")
		case len(c.Links) == 0:
			b.WriteString("\nNo link leaves published/, so a copy of it dangles nowhere.\n")
		default:
			fmt.Fprintf(&b, "\n%d links leave published/. They work on this site, and dangle in someone else's copy: make each absolute, or move what it points at into published/.\n", len(c.Links))
			for _, l := range c.Links {
				fmt.Fprintf(&b, "  %s\n", l)
			}
		}
		return b.String()
	}
	if c.Kind == "snapshot" {
		fmt.Fprintf(&b, "%s, a view, kept as a snapshot, its references at %s (%s)\n", c.File, c.At.Short, c.AtWhy)
		if c.NotView != "" {
			fmt.Fprintf(&b, "\nIts first paragraph isn't a view: it starts %q. A view's first paragraph starts **View (<source>):**, and its source can hold parentheses only if they're balanced.\n", c.NotView)
		}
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
	n := c.Failed()
	if c.NotView != "" {
		n--
	}
	if n > 0 {
		fmt.Fprintf(b, "\n%d of %d references name something that isn't there.\n", n, len(c.Anchors))
	} else {
		fmt.Fprintf(b, "\nEvery reference resolved (%d).\n", len(c.Anchors))
	}
	if c.NotView != "" {
		b.WriteString("It isn't a view yet, so its page won't show one.\n")
	}
}

// PageOf is the page a file has on the site: the draft's, a plan's, an
// as-built's (crepe). ok is false
// when the file has no page, and why says so.
func PageOf(s *Site, rel string) (href string, ok bool, why string) {
	rel = filepath.ToSlash(rel)
	if rel == DraftFile {
		return "draft/", true, ""
	}
	for _, p := range s.Plans {
		if p.File == rel {
			return p.Href, true, ""
		}
		if p.AsBuilt != nil && p.AsBuilt.File == rel {
			return p.AsBuilt.Href, true, ""
		}
	}
	for _, p := range s.Published {
		if p.File == rel {
			return p.Href, true, ""
		}
	}
	if DocKind(rel) == "plan" || DocKind(rel) == "as-built" {
		return "", false, fmt.Sprintf("%s isn't committed at %s, so it has no page yet; phoropter check %s reads it from the working tree", rel, s.Generated.Short, rel)
	}
	return "", false, fmt.Sprintf("%s has no page of its own: pages are for plans, as-builts and the draft", rel)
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
