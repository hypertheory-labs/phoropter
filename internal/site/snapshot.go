package site

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// Snapshots (tabby): the pair's current view on one topic, committed in
// snapshots/<topic>.md. A lens's syntax, plus `at:`, the commit the view was
// taken at, and the view itself, the intro's first paragraph, written
// **View (<source>):** like a reason. Its evidence is an entry, a plan, or
// code no plan explains yet. Only the latest is the view: retaking one
// rewrites the file, and git keeps the earlier ones. Phoropter states facts
// about it (what's landed since, which code a plan now explains) and never a
// verdict.

const SnapshotDir = "snapshots"

type Snapshot struct {
	Name, File, Href string
	Title            string
	At               string  // as written
	AtCommit         *Commit // when At is a commit here
	View, ViewSource string  // "" when the first paragraph isn't a view
	Intro, Closing   string  // the intro after the view, and the prose after the list
	Items            []*SnapshotItem
	Taken            [2]string // the commit that last wrote the file, and its date
	Since            []SinceRef
	Earlier          []SnapshotVersion
}

type SnapshotItem struct {
	Ref, Note   string
	Quote       string
	HasQuote    bool
	Anchor      *ResolvedAnchor
	ExplainedBy []EntryRef // for code: the entries anchored at it
	Snapshot    *Snapshot  // when the evidence is another snapshot (cheviot)
	Cite        *Cite      // when the evidence is another repository's, never resolved (cretonne)
}

// IsCode: evidence that points at code, not at a plan, an entry, or another
// snapshot.
func (it *SnapshotItem) IsCode() bool {
	return it.Anchor != nil && (it.Anchor.Target.Kind == TFile || it.Anchor.Target.Kind == TSymbol) && !it.IsSnapshot()
}

// IsSnapshot: evidence at another snapshot's file, a smaller view this one
// grows from (cheviot).
func (it *SnapshotItem) IsSnapshot() bool {
	return it.Anchor != nil && it.Anchor.Target.Kind == TFile && snapshotFileRE.MatchString(it.Anchor.Target.File)
}

// A Touch is how an anchor reaches a snapshot (cheviot): at a piece of its
// evidence, at the snapshot's own file, or at the code one of its evidence
// entries is anchored at (Ground).
type Touch struct {
	Snapshot *Snapshot
	Item     *SnapshotItem // nil when the anchor is at the snapshot itself
	Ground   bool          // reached through Item's entry's own anchors
}

// Why says how, for a reader of check or of a page.
func (t Touch) Why() string {
	switch {
	case t.Item == nil:
		return "anchors at the snapshot itself"
	case t.Ground:
		return "anchors where evidence " + t.Item.Ref + " is anchored"
	}
	return "anchors at evidence " + t.Item.Ref
}

type SinceRef struct {
	EntryRef
	Touch Touch
}

// Touches says whether an anchor reaches the snapshot, and how: its evidence
// first, then its own file, then the ground its entries stand on, one step
// and no further.
func (sn *Snapshot) Touches(ra *ResolvedAnchor) (Touch, bool) {
	for _, it := range sn.Items {
		e := it.Anchor
		if e == nil {
			continue
		}
		switch {
		case e.Entry != nil && ra.Entry != nil && ra.Entry.Entry == e.Entry.Entry,
			e.Plan != nil && ra.Plan == e.Plan,
			it.IsCode() && samePlace(ra, e):
			return Touch{sn, it, false}, true
		}
	}
	if ra.Target.Kind == TFile && ra.Target.File == sn.File {
		return Touch{Snapshot: sn}, true
	}
	for _, it := range sn.Items {
		if it.Anchor == nil || it.Anchor.Entry == nil {
			continue
		}
		for _, theirs := range it.Anchor.Entry.Entry.Resolved {
			if samePlace(ra, theirs) {
				return Touch{sn, it, true}, true
			}
		}
	}
	return Touch{}, false
}

// samePlace: two anchors at the same file or symbol, in the same section
// when both name a heading path, and sharing a line when both quote one, as
// explainedBy reads it. By key, since code no plan
// anchors at yet has no Place.
func samePlace(a, b *ResolvedAnchor) bool {
	code := func(ra *ResolvedAnchor) bool { return ra.Target.Kind == TFile || ra.Target.Kind == TSymbol }
	if !code(a) || !code(b) || placeKey(a.Target) != placeKey(b.Target) {
		return false
	}
	// Two heading paths in one file are one place only when one is inside
	// the other.
	pa, pb := a.Target.Path, b.Target.Path
	for i := 0; i < len(pa) && i < len(pb); i++ {
		if pa[i] != pb[i] {
			return false
		}
	}
	la, lb := lines(a), lines(b)
	if la == nil || lb == nil {
		return true
	}
	for n := range la {
		if lb[n] {
			return true
		}
	}
	return false
}

// SnapshotsTouched is every snapshot an anchor reaches, for a draft (cheviot).
func SnapshotsTouched(s *Site, ra *ResolvedAnchor) []Touch {
	var out []Touch
	for _, sn := range s.Snapshots {
		if t, ok := sn.Touches(ra); ok {
			out = append(out, t)
		}
	}
	return out
}

type SnapshotVersion struct {
	SHA, Short, Date, View, ViewSource string
	Title                              string // grenadine
}

// A view's source can hold one level of balanced parentheses (mohair).
var viewRE = regexp.MustCompile(`(?s)^\*\*View \(((?:[^()]|\([^()]*\))*)\):\*\*\s*(.*)$`)
var quoteLineRE = regexp.MustCompile("^quote:\\s*(`.*)$")
var snapshotFileRE = regexp.MustCompile(`^snapshots/[^/]+\.md$`)
var atCommitRE = regexp.MustCompile("^at\\s+`([0-9a-f]{7,40})`")

func ParseSnapshot(source string) *Snapshot {
	l := ParseLens(source)
	sn := &Snapshot{Title: l.Title, Closing: l.Closing}
	if m := frontmatterRE.FindStringSubmatch(source); m != nil {
		for _, line := range strings.Split(m[1], "\n") {
			if k, v, ok := strings.Cut(line, ":"); ok && strings.TrimSpace(k) == "at" {
				sn.At = strings.TrimSpace(v)
			}
		}
	}
	first, rest, _ := strings.Cut(l.Intro, "\n\n")
	if m := viewRE.FindStringSubmatch(strings.TrimSpace(first)); m != nil {
		sn.ViewSource, sn.View = strings.TrimSpace(m[1]), strings.TrimSpace(m[2])
		sn.Intro = strings.TrimSpace(rest)
	} else {
		sn.Intro = l.Intro
	}
	for _, li := range l.Items {
		it := &SnapshotItem{Ref: li.Ref}
		// Another repository's page or file, with ` at `<sha>`` after it when
		// the address doesn't name its commit (cretonne).
		if IsWebAddress(li.Ref) {
			written := "`" + li.Ref + "`"
			if m := atCommitRE.FindStringSubmatch(li.Note); m != nil {
				written += " at `" + m[1] + "`"
				li.Note = strings.TrimSpace(li.Note[len(m[0]):])
			}
			c := ParseCite(written)
			it.Cite = &c
		}
		// A line of the note that is only `quote: <code span>` is the item's
		// quote, as an anchor's is; the rest stays the note.
		var note []string
		for _, line := range strings.Split(li.Note, "\n") {
			if m := quoteLineRE.FindStringSubmatch(strings.TrimSpace(line)); m != nil && !it.HasQuote {
				if inner, after, ok := codeSpan(m[1]); ok && strings.TrimSpace(after) == "" {
					it.Quote, it.HasQuote = inner, true
					continue
				}
			}
			note = append(note, line)
		}
		it.Note = strings.TrimSpace(strings.Join(note, "\n"))
		sn.Items = append(sn.Items, it)
	}
	return sn
}

// normalizeRef accepts an entry's title with its kind in front, as a lens
// does ("Decline: …"), and gives the reference as an anchor writes it.
func normalizeRef(cx *Context, ref string) string {
	file, title, ok := strings.Cut(ref, " › ")
	if !ok || !cx.OnSite[strings.TrimSpace(file)] {
		return ref
	}
	file, title = strings.TrimSpace(file), strings.TrimSpace(title)
	for _, d := range cx.Docs {
		if d.File != file {
			continue
		}
		for _, e := range d.Entries {
			if e.Title == title {
				return ref
			}
		}
		for _, e := range d.Entries {
			if e.Kind != "" && title == e.Kind+": "+e.Title {
				return file + " › " + e.Title
			}
		}
	}
	return ref
}

// itemDoc is a snapshot's or a lens's references as a document of one entry
// per item, each with one anchor, so they resolve exactly as anchors do.
func itemDoc(cx *Context, file string, refs []string, quotes []Anchor) *Plan {
	pd := &PlanDoc{}
	for i, ref := range refs {
		a := quotes[i]
		a.Where = normalizeRef(cx, ref)
		pd.Entries = append(pd.Entries, &Entry{Kind: "Item", Title: fmt.Sprint(i + 1), Slug: fmt.Sprintf("item-%d", i+1), Anchors: []Anchor{a}})
	}
	p := &Plan{Doc: Doc{File: file, Doc: pd}}
	for _, e := range pd.Entries {
		p.Doc.Entries = append(p.Doc.Entries, &ResolvedEntry{Entry: e})
	}
	ResolveEntries(cx, p, &p.Doc, []Commit{cx.Generated}, PackagesOf(cx, []*Doc{&p.Doc}), false)
	return p
}

// ReadSnapshots reads every snapshot at the site's commit and resolves it.
func ReadSnapshots(s *Site) []*Snapshot {
	defer timed("ReadSnapshots: the views and their evidence")()
	cx := s.Context
	var out []*Snapshot
	for _, f := range cx.Repo.Files(cx.Generated.SHA, SnapshotDir) {
		if !snapshotFileRE.MatchString(f) {
			continue
		}
		text, _ := cx.Repo.Show(cx.Generated.SHA, f)
		sn := ParseSnapshot(text)
		sn.File = f
		sn.Name = strings.TrimSuffix(strings.TrimPrefix(f, SnapshotDir+"/"), ".md")
		sn.Href = SnapshotDir + "/" + Slugify(sn.Name) + "/"
		if sn.Title == "" {
			sn.Title = sn.Name
		}
		ResolveSnapshot(s, sn)
		history(s, sn)
		out = append(out, sn)
	}
	sort.SliceStable(out, func(i, j int) bool { return localeLess(out[i].Title, out[j].Title) })
	byFile := map[string]*Snapshot{}
	for _, sn := range out {
		byFile[sn.File] = sn
	}
	for _, sn := range out {
		for _, it := range sn.Items {
			if it.IsSnapshot() {
				it.Snapshot = byFile[it.Anchor.Target.File]
			}
		}
	}
	return out
}

func ResolveSnapshot(s *Site, sn *Snapshot) {
	cx := s.Context
	var refs []string
	var anchors []Anchor
	var resolved []*SnapshotItem
	for _, it := range sn.Items {
		if it.Cite != nil {
			continue
		}
		refs = append(refs, it.Ref)
		anchors = append(anchors, Anchor{Quote: it.Quote, HasQuote: it.HasQuote})
		resolved = append(resolved, it)
	}
	p := itemDoc(cx, sn.File, refs, anchors)
	for i, it := range resolved {
		it.Anchor = p.Doc.Entries[i].Resolved[0]
		if it.IsCode() {
			it.ExplainedBy = explainedBy(it.Anchor)
		}
	}
	if sn.At != "" {
		if sha := cx.Repo.Resolve(sn.At); sha != "" {
			sn.AtCommit = &Commit{SHA: sha, Short: cx.Repo.Short(sha), Role: "at"}
		}
	}
	sn.Since = since(s, sn)
}

// lines is the set of lines a found quote covers in its generated view.
func lines(ra *ResolvedAnchor) map[int]bool {
	if !ra.Anchor.HasQuote || len(ra.Views) == 0 {
		return nil
	}
	v := ra.Views[len(ra.Views)-1]
	if v.Status != "found" {
		return nil
	}
	out := map[int]bool{}
	for _, m := range v.At {
		for _, n := range m {
			out[n] = true
		}
	}
	return out
}

// explainedBy is the entries anchored at a code item's place. When both the
// item and an entry's anchor quote lines, they have to share one; otherwise
// being at the same file or symbol is enough.
func explainedBy(ra *ResolvedAnchor) []EntryRef {
	if ra.Place == nil {
		return nil
	}
	mine := lines(ra)
	var out []EntryRef
	seen := map[*ResolvedEntry]bool{}
	for _, r := range ra.Place.Refs {
		if seen[r.Entry] {
			continue
		}
		hit := true
		if mine != nil {
			for _, theirs := range r.Entry.Resolved {
				if theirs.Anchor != r.Anchor {
					continue
				}
				if l := lines(theirs); l != nil {
					hit = false
					for n := range l {
						if mine[n] {
							hit = true
							break
						}
					}
				}
				break
			}
		}
		if hit {
			seen[r.Entry] = true
			out = append(out, EntryRef{Plan: r.Plan, Doc: r.Doc, Entry: r.Entry})
		}
	}
	return out
}

// since is every entry in a plan or as-built added after `at:` that touches
// the snapshot: its evidence, its own file, or the code its evidence entries
// are anchored at (cheviot). Each document counts from its own added commit.
// Newest first. Nothing when `at:` isn't a commit here.
func since(s *Site, sn *Snapshot) []SinceRef {
	if sn.AtCommit == nil {
		return nil
	}
	after := map[string]bool{}
	out, _ := s.Context.Repo.git("rev-list", sn.AtCommit.SHA+".."+s.Generated.SHA)
	for _, h := range strings.Fields(out) {
		after[h] = true
	}
	var refs []SinceRef
	for _, p := range s.Plans {
		docs := []*Doc{&p.Doc}
		if p.AsBuilt != nil {
			docs = append(docs, p.AsBuilt)
		}
		for _, d := range docs {
			if d.Added == nil || !after[d.Added.SHA] {
				continue
			}
			for _, e := range d.Entries {
				for _, ra := range e.Resolved {
					if t, ok := sn.Touches(ra); ok {
						refs = append(refs, SinceRef{EntryRef{Plan: p, Doc: d, Entry: e}, t})
						break
					}
				}
			}
		}
	}
	sort.SliceStable(refs, func(i, j int) bool { return refs[i].Doc.Added.Time > refs[j].Doc.Added.Time })
	return refs
}

// history: the commit that last wrote the file is when it was taken; each
// earlier commit that changed it holds an earlier view.
func history(s *Site, sn *Snapshot) {
	repo := s.Context.Repo
	log := repo.Log(s.Generated.SHA, sn.File)
	if len(log) == 0 {
		return
	}
	sn.Taken = log[0]
	for _, c := range log[1:] {
		text, ok := repo.Show(c[0], sn.File)
		if !ok {
			continue // deleted there; the next one down has its last view
		}
		old := ParseSnapshot(text)
		sn.Earlier = append(sn.Earlier, SnapshotVersion{SHA: c[0], Short: repo.Short(c[0]), Date: c[1], View: old.View, ViewSource: old.ViewSource, Title: old.Title})
	}
}

// Unexplained counts code items no plan's entry is anchored at, and code items.
func (sn *Snapshot) Unexplained() (n, code int) {
	for _, it := range sn.Items {
		if it.IsCode() {
			code++
			if len(it.ExplainedBy) == 0 {
				n++
			}
		}
	}
	return n, code
}

// --- pages ---

func entryLink(here, itemprop, rel string, r EntryRef) string {
	if rel != "" {
		rel = ` rel="` + rel + `"`
	}
	return fmt.Sprintf(`<a%s itemprop="%s" href="%s#%s">%s</a> <span class="meta">in %s</span>`, rel, itemprop, Rel(here, r.Doc.Href), r.Entry.Slug, kindTitle(r.Entry), docName(r))
}

func viewHTMLOf(view, source string) string {
	if view == "" {
		return `<p class="note">No view: a snapshot's first paragraph is its view, written <code>**View (&lt;who&gt;):** …</code>.</p>`
	}
	return fmt.Sprintf(`<div class="snapshot-view"><p><strong>View (<span itemprop="viewSource">%s</span>):</strong></p><div itemprop="snapshotView">%s</div></div>`, esc(source), block(view))
}

func SnapshotsPage(s *Site) Page {
	here := SnapshotDir + "/"
	var items []string
	for _, sn := range s.Snapshots {
		at := esc(sn.At)
		if sn.AtCommit != nil {
			at = sn.AtCommit.Short
		}
		view := `<span class="note">no view</span>`
		if sn.View != "" {
			view = fmt.Sprintf(`<span itemprop="snapshotView">%s</span>`, inline(firstSentence(sn.View)))
		}
		// How far behind it is (chintz; moved here from the home by sharkskin):
		// a fact, not a warning, and zero said too, so a reader can tell it
		// from a site that doesn't count.
		n := len(sn.Since)
		since := `<data itemprop="sinceCount" value="0">nothing added since</data> touches it`
		switch {
		case n == 1:
			since = fmt.Sprintf(`<a href="%s#since"><data itemprop="sinceCount" value="1">1 entry</data> added since</a> touches it`, Rel(here, sn.Href))
		case n > 1:
			since = fmt.Sprintf(`<a href="%s#since"><data itemprop="sinceCount" value="%d">%d entries</data> added since</a> touch it`, Rel(here, sn.Href), n, n)
		}
		if sn.AtCommit == nil {
			since = `<span class="note">not a commit here</span>`
		}
		items = append(items, fmt.Sprintf(`<li itemprop="snapshot" itemscope><a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a> <span class="meta">at <code itemprop="at">%s</code>; %s</span>: %s</li>`, Rel(here, sn.Href), inline(sn.Title), at, since, view))
	}
	return listPage(s, here, "Snapshots", "The pair’s current view of each facet, kept as a snapshot as of one commit, with the entries and code it rests on: <code>snapshots/&lt;topic&gt;.md</code>. A view, not testimony. Only the latest is the view; retaking one rewrites the file, and git keeps the earlier ones. Changing our mind retakes the view; deleting one says the facet no longer matters.", items, "No snapshots yet. A snapshot is a file in <code>snapshots/</code>; the guide says how to take one.")
}

// firstSentence is a view's opening, for a list.
func firstSentence(s string) string {
	s = strings.Join(strings.Fields(s), " ")
	if i := strings.Index(s, ". "); i >= 0 {
		return s[:i+1]
	}
	return s
}

func SnapshotPage(s *Site, sn *Snapshot) Page {
	here := sn.Href
	at := fmt.Sprintf(`<dd><code itemprop="at">%s</code> <span class="note">not a commit here, so nothing can be said about what’s landed since</span></dd>`, esc(sn.At))
	switch {
	case sn.AtCommit != nil:
		at = fmt.Sprintf(`<dd><data itemprop="at" value="%s"><code>%s</code></data></dd>`, sn.AtCommit.SHA, esc(sn.AtCommit.Short))
	case sn.At == "":
		at = `<dd class="note">not given, so nothing can be said about what’s landed since</dd>`
	}
	taken := ""
	if sn.Taken[0] != "" {
		taken = fmt.Sprintf(`<dt>Last written</dt><dd><data itemprop="taken" value="%s"><code>%s</code></data>, <time itemprop="takenDate" datetime="%s">%s</time></dd>`, sn.Taken[0], esc(short(sn.Taken[0])), sn.Taken[1], sn.Taken[1])
	}
	unexplained, code := sn.Unexplained()

	var items []string
	for _, it := range sn.Items {
		note, explained := "", ""
		if it.Note != "" {
			note = fmt.Sprintf(`<div class="note-text" itemprop="note">%s</div>`, block(it.Note))
			if a := against(it.Note); a != "" {
				note += fmt.Sprintf(`<meta itemprop="against" content="%s">`, esc(a))
			}
		}
		if it.IsSnapshot() {
			explained = `<p class="pair">A snapshot, but not one on this site.</p>`
			if o := it.Snapshot; o != nil {
				view := "no view"
				if o.View != "" {
					view = inline(firstSentence(o.View))
				}
				explained = fmt.Sprintf(`<p class="pair">A snapshot: <a itemprop="snapshotEvidence" href="%s">%s</a>, whose view is: %s</p>`, Rel(here, o.Href), inline(o.Title), view)
			}
		}
		if it.IsCode() {
			if len(it.ExplainedBy) == 0 {
				explained = `<p class="pair">No plan explains this code yet.</p>`
			} else {
				var links []string
				for _, r := range it.ExplainedBy {
					links = append(links, entryLink(here, "explainedBy", "anchored-by", r))
				}
				explained = fmt.Sprintf(`<p class="pair">Explained by: %s.</p>`, strings.Join(links, "; "))
			}
		}
		where := ""
		if it.Cite != nil {
			where = citesHTML([]Cite{*it.Cite})
		} else {
			where = anchorHTML(here, nil, it.Anchor)
		}
		items = append(items, fmt.Sprintf(`<li itemprop="evidence" itemscope id="evidence-%d">
%s%s%s%s</li>`, len(items)+1, where, note, explained, reachesHTML(here, it)))
	}

	var sinceItems []string
	for _, r := range sn.Since {
		sinceItems = append(sinceItems, fmt.Sprintf(`<li>%s <span class="meta">(%s)</span></li>`, entryLink(here, "since", "", r.EntryRef), inline(r.Touch.Why())))
	}
	sinceHTML := ""
	if sn.AtCommit != nil {
		sinceHTML = `<p>Nothing added since it was taken touches it: no entry anchors at its evidence, at this snapshot, or at the code its evidence entries are anchored at.</p>`
		if len(sinceItems) > 0 {
			sinceHTML = fmt.Sprintf(`<p>Entries in plans and as-builts added since <code>%s</code> that anchor at its evidence (an entry or plan it names, or its code), at this snapshot itself, or at the code its evidence entries are anchored at. Whether we moved on or strayed is said in the view, when it’s retaken.</p>
<ul class="list">%s</ul>`, esc(sn.AtCommit.Short), strings.Join(sinceItems, "\n"))
		}
		sinceHTML = "<section id=\"since\">\n<h2>Since it was taken</h2>\n" + sinceHTML + "\n</section>"
	}

	var earlier []string
	for _, v := range sn.Earlier {
		view := `<span class="note">no view</span>`
		if v.View != "" {
			view = fmt.Sprintf(`<span itemprop="snapshotView">%s</span> <span class="meta">(<span itemprop="viewSource">%s</span>)</span>`, inline(firstSentence(v.View)), esc(v.ViewSource))
		}
		earlier = append(earlier, fmt.Sprintf(`<li itemprop="earlier" itemscope><data itemprop="commit" value="%s"><code>%s</code></data>, <time itemprop="date" datetime="%s">%s</time>, <span itemprop="title">%s</span>: %s</li>`, v.SHA, esc(v.Short), v.Date, v.Date, inline(v.Title), view))
	}
	earlierHTML := ""
	if len(earlier) > 0 {
		earlierHTML = fmt.Sprintf("<section>\n<h2>Earlier views</h2>\n<p>The file at each earlier commit that changed it, newest first: <code>git show &lt;commit&gt;:%s</code>.</p>\n<ul class=\"list\">%s</ul>\n</section>", esc(sn.File), strings.Join(earlier, "\n"))
	}

	intro, closing := "", ""
	if sn.Intro != "" {
		intro = fmt.Sprintf(`<div class="intro" itemprop="intro">%s</div>`, block(sn.Intro))
	}
	if sn.Closing != "" {
		closing = fmt.Sprintf(`<div class="intro" itemprop="closing">%s</div>`, block(sn.Closing))
	}
	return layout(s, here, sn.Title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a> · <a rel="up" href="../">views</a></nav>
<article class="snapshot" itemscope>
<p class="draft-label">A view, kept as a snapshot: what the pair thinks now about one topic, as of one commit. A view, not testimony.</p>
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>File</dt><dd><code itemprop="file">%s</code></dd>
<dt>Taken at</dt>%s
%s
<dt>Evidence</dt><dd><span itemprop="itemCount">%d</span> items, <span itemprop="codeCount">%d</span> of them code; <span itemprop="unexplained">%d</span> no plan explains yet</dd>
</dl>
%s
%s
<section>
<h2>Evidence</h2>
<ol class="evidence">
%s
</ol>
%s
</section>
%s
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), inline(sn.Title), esc(sn.File), at, taken, len(sn.Items), code, unexplained, viewHTMLOf(sn.View, sn.ViewSource), intro, strings.Join(items, "\n"), closing, sinceHTML, earlierHTML), "")
}

// reachesHTML is where an entry or a plan in a view's evidence is anchored
// now (tricotine), so a view leads from its topic, through its decisions, to
// the files. An entry lists each of its anchors: code with its lines at the
// generated commit, or where jersey traced a gone quote; another entry or
// plan as a link, and no further. A plan lists the places its entries are
// anchored at, once each, with how many.
func reachesHTML(here string, it *SnapshotItem) string {
	ra := it.Anchor
	if ra == nil || it.IsSnapshot() {
		return ""
	}
	var leaves []string
	switch {
	case ra.Entry != nil:
		for _, theirs := range ra.Entry.Entry.Resolved {
			if l := leafHTML(here, theirs); l != "" {
				leaves = append(leaves, l)
			}
		}
	case ra.Plan != nil:
		var order []*Place
		count := map[*Place]int{}
		for _, e := range ra.Plan.Entries {
			seen := map[*Place]bool{}
			for _, theirs := range e.Resolved {
				p := theirs.Place
				if p == nil || seen[p] {
					continue
				}
				seen[p] = true
				if count[p] == 0 {
					order = append(order, p)
				}
				count[p]++
			}
		}
		for _, p := range order {
			n := "1 entry"
			if count[p] > 1 {
				n = fmt.Sprintf("%d entries", count[p])
			}
			leaves = append(leaves, fmt.Sprintf(`<a rel="anchored-at" itemprop="reaches" href="%s"><code>%s</code></a> <span class="meta">%s</span>`, Rel(here, p.Href), esc(p.Label), n))
		}
	}
	if len(leaves) == 0 {
		return ""
	}
	return `<div class="reaches"><span class="label">reaches</span><ul><li>` + strings.Join(leaves, "</li>\n<li>") + "</li></ul></div>"
}

// leafHTML is one anchor of an evidence entry, as it is now.
func leafHTML(here string, ra *ResolvedAnchor) string {
	switch {
	case ra.Entry != nil:
		return fmt.Sprintf(`<a rel="anchored-at" itemprop="reaches" href="%s#%s">%s</a> <span class="meta">in %s</span>`, Rel(here, ra.Entry.Doc.Href), ra.Entry.Entry.Slug, kindTitle(ra.Entry.Entry), docName(*ra.Entry))
	case ra.Plan != nil:
		return fmt.Sprintf(`<a rel="anchored-at" itemprop="reaches" href="%s">%s</a> <span class="meta">%s</span>`, Rel(here, ra.Plan.Href), inline(ra.Plan.Doc.Doc.Title), esc(ra.Plan.Name))
	case ra.Place == nil:
		return ""
	}
	link := fmt.Sprintf(`<a rel="anchored-at" itemprop="reaches" href="%s"><code>%s</code></a>`, Rel(here, ra.Place.Href), esc(ra.Place.Label))
	if len(ra.Views) == 0 {
		return link
	}
	v := ra.Views[len(ra.Views)-1]
	now := ""
	switch {
	case v.Trace != nil:
		now = v.Trace.Where()
	case v.Status == "found" && len(v.At) > 0 && len(v.At[0]) > 0:
		m := v.At[0]
		now = linesText(m[0], m[len(m)-1])
	case (v.Status == "found" || v.Status == "no-quote") && v.StartLine != 0:
		now = linesText(v.StartLine, v.EndLine)
	case v.Status == "no-quote":
		now = "the whole file"
	case v.Status == "no-index":
		now = "not indexed here, so where it is now isn't known"
	case ra.Anchor.IsNew:
		now = "not there"
	default:
		now = "not there now"
	}
	return link + ` <span class="meta">` + inline(now) + `</span>`
}

// against is a note's Against (grenadine): from the first line that starts
// "Against" ("Against:", "Against, maybe:") to the note's end, as one line.
// "" when there's none.
func against(note string) string {
	lines := strings.Split(note, "\n")
	for i, l := range lines {
		if strings.HasPrefix(strings.TrimSpace(l), "Against") {
			var out []string
			for _, m := range lines[i:] {
				out = append(out, strings.TrimSpace(m))
			}
			return strings.Join(out, " ")
		}
	}
	return ""
}
