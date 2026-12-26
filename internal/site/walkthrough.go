package site

// Walkthroughs (drill): a view's long form, prose in teaching order with the
// code it talks about drawn in. Each excerpt is an anchor, resolved at the
// walkthrough's at: and at the generated commit, so its page says, excerpt by
// excerpt, whether the code is as it was when the walkthrough was taken.

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// WalkthroughDir holds them, under the views they serve. Views are read from
// the top of snapshots/ only, so a folder under it doesn't disturb them.
const WalkthroughDir = SnapshotDir + "/walkthroughs"

var walkthroughFileRE = regexp.MustCompile(`^snapshots/walkthroughs/[^/]+\.md$`)

type Walkthrough struct {
	Name, File, Href, Title string
	Serves                  []string    // the view files, as written
	ServesViews             []*Snapshot // those that are views on this site
	At                      string
	AtCommit                *Commit
	Blocks                  []WalkBlock
	Taken                   [2]string
}

// A WalkBlock is prose, or one excerpt.
type WalkBlock struct {
	Prose   string
	Excerpt *Excerpt
}

type Excerpt struct {
	Ref, Quote, Note string
	HasQuote         bool
	Anchor           *ResolvedAnchor // with only its generated view, for drawing
	Drift            string          // as taken, changed, gone; "" when it isn't code or there's no at:
	Status           string          // the generated view's status
}

// Drift's words, for the page and for check.
func (e *Excerpt) DriftWords(at string) string {
	switch e.Drift {
	case "as taken":
		return "as it was when this was taken, at " + at
	case "changed":
		return "changed since this was taken at " + at + ": read the paragraph around it against the code"
	case "gone":
		return "not in the code now (" + e.Status + "): the paragraph around it describes something that has moved or gone"
	}
	return ""
}

func IsWalkthroughFile(rel string) bool { return walkthroughFileRE.MatchString(rel) }

// ParseWalkthrough reads the frontmatter (serves:, at:), the title, and the
// body as prose and excerpts. An excerpt is a bullet whose whole text is a
// code span, outside a fenced block, with its indented lines under it: a
// `quote:` line, and anything else as its note.
func ParseWalkthrough(source string) *Walkthrough {
	w := &Walkthrough{}
	body := source
	if m := frontmatterRE.FindStringSubmatch(source); m != nil {
		body = source[len(m[0]):]
		for _, line := range strings.Split(m[1], "\n") {
			k, v, ok := strings.Cut(line, ":")
			if !ok {
				continue
			}
			switch strings.TrimSpace(k) {
			case "at":
				w.At = strings.TrimSpace(v)
			case "serves":
				for _, f := range strings.Split(v, ",") {
					if f = strings.Trim(strings.TrimSpace(f), "`"); f != "" {
						w.Serves = append(w.Serves, f)
					}
				}
			}
		}
	}
	lines := strings.Split(body, "\n")
	var prose []string
	flush := func() {
		if t := strings.TrimSpace(strings.Join(prose, "\n")); t != "" {
			w.Blocks = append(w.Blocks, WalkBlock{Prose: t})
		}
		prose = nil
	}
	fence := ""
	for i := 0; i < len(lines); i++ {
		line := lines[i]
		t := strings.TrimSpace(line)
		if fence == "" && w.Title == "" && strings.HasPrefix(line, "# ") {
			w.Title = strings.TrimSpace(line[2:])
			continue
		}
		if f := fenceOf(t); f != "" {
			if fence == "" {
				fence = f
			} else if strings.HasPrefix(t, fence) && strings.TrimLeft(t, fence[:1]) == "" {
				fence = ""
			}
			prose = append(prose, line)
			continue
		}
		if fence != "" || !strings.HasPrefix(line, "- ") {
			prose = append(prose, line)
			continue
		}
		ref, rest, ok := codeSpan(strings.TrimSpace(line[2:]))
		if !ok || strings.TrimSpace(rest) != "" {
			prose = append(prose, line)
			continue
		}
		flush()
		e := &Excerpt{Ref: ref}
		var note []string
		for i+1 < len(lines) {
			next := lines[i+1]
			if next != "" && next[0] != ' ' && next[0] != '\t' {
				break
			}
			if strings.TrimSpace(next) == "" {
				// A blank line belongs to the excerpt only if what follows is indented.
				j := i + 1
				for j < len(lines) && strings.TrimSpace(lines[j]) == "" {
					j++
				}
				if j >= len(lines) || (lines[j][0] != ' ' && lines[j][0] != '\t') {
					break
				}
			}
			i++
			nt := strings.TrimSpace(next)
			if m := quoteLineRE.FindStringSubmatch(nt); m != nil && !e.HasQuote {
				if inner, after, ok := codeSpan(m[1]); ok && strings.TrimSpace(after) == "" {
					e.Quote, e.HasQuote = inner, true
					continue
				}
			}
			note = append(note, next)
		}
		e.Note = strings.TrimSpace(dedentLines(note))
		w.Blocks = append(w.Blocks, WalkBlock{Excerpt: e})
	}
	flush()
	return w
}

// fenceOf: the fence a line opens or closes (``` or ~~~, three or more), or "".
func fenceOf(t string) string {
	for _, c := range []string{"`", "~"} {
		if strings.HasPrefix(t, c+c+c) {
			n := len(t) - len(strings.TrimLeft(t, c))
			return strings.Repeat(c, n)
		}
	}
	return ""
}

func dedentLines(lines []string) string {
	cut := -1
	for _, l := range lines {
		if strings.TrimSpace(l) == "" {
			continue
		}
		n := len(l) - len(strings.TrimLeft(l, " \t"))
		if cut < 0 || n < cut {
			cut = n
		}
	}
	out := make([]string, len(lines))
	for i, l := range lines {
		if len(l) >= cut && cut > 0 {
			out[i] = l[cut:]
		} else {
			out[i] = strings.TrimLeft(l, " \t")
		}
	}
	return strings.Join(out, "\n")
}

// Excerpts, in order.
func (w *Walkthrough) Excerpts() []*Excerpt {
	var out []*Excerpt
	for _, b := range w.Blocks {
		if b.Excerpt != nil {
			out = append(out, b.Excerpt)
		}
	}
	return out
}

// ResolveWalkthrough resolves each excerpt at the walkthrough's at: (when
// it's a commit here) and at the generated commit, and says how it drifted.
func ResolveWalkthrough(s *Site, w *Walkthrough) {
	cx := s.Context
	if w.At != "" {
		if sha := cx.Repo.Resolve(w.At); sha != "" {
			w.AtCommit = &Commit{SHA: sha, Short: cx.Repo.Short(sha), Role: "at"}
		}
	}
	commits := []Commit{cx.Generated}
	if w.AtCommit != nil && w.AtCommit.SHA != cx.Generated.SHA {
		commits = []Commit{*w.AtCommit, cx.Generated}
	}
	excerpts := w.Excerpts()
	var refs []string
	var anchors []Anchor
	for _, e := range excerpts {
		refs = append(refs, e.Ref)
		anchors = append(anchors, Anchor{Quote: e.Quote, HasQuote: e.HasQuote})
	}
	p := itemDocAt(cx, w.File, refs, anchors, commits)
	for i, e := range excerpts {
		ra := p.Doc.Entries[i].Resolved[0]
		var at, gen *View
		for _, v := range ra.Views {
			switch v.Role {
			case "at":
				at = v
			case cx.Generated.Role:
				gen = v
			}
		}
		if gen == nil && len(ra.Views) > 0 {
			gen = ra.Views[len(ra.Views)-1]
		}
		drawn := *ra
		drawn.Views = nil
		if gen != nil {
			drawn.Views = []*View{gen}
			e.Status = gen.Status
			switch {
			case gen.Status != "found" && gen.Status != "no-quote":
				e.Drift = "gone"
			case w.AtCommit == nil:
			case len(commits) == 1:
				e.Drift = "as taken"
			case at != nil && at.Status == gen.Status && hunkText(at) == hunkText(gen):
				e.Drift = "as taken"
			default:
				e.Drift = "changed"
			}
		}
		e.Anchor = &drawn
	}
	byFile := map[string]*Snapshot{}
	for _, sn := range s.Snapshots {
		byFile[sn.File] = sn
	}
	for _, f := range w.Serves {
		if sn := byFile[f]; sn != nil {
			w.ServesViews = append(w.ServesViews, sn)
		}
	}
	if log := cx.Repo.Log(s.Generated.SHA, w.File); len(log) > 0 {
		w.Taken = log[0]
	}
}

func hunkText(v *View) string {
	var b strings.Builder
	for _, h := range v.Hunks {
		b.WriteString(strings.Join(h.Lines, "\n"))
		b.WriteString("\n--\n")
	}
	return b.String()
}

// itemDocAt is itemDoc at the commits given, so a walkthrough's excerpts
// resolve at its at: as well as now.
func itemDocAt(cx *Context, file string, refs []string, quotes []Anchor, commits []Commit) *Plan {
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
	ResolveEntries(cx, p, &p.Doc, commits, PackagesOf(cx, []*Doc{&p.Doc}), false)
	return p
}

// ReadWalkthroughs reads every walkthrough at the site's commit, after the
// views, which they name.
func ReadWalkthroughs(s *Site) []*Walkthrough {
	defer timed("ReadWalkthroughs: views' long forms, excerpt by excerpt")()
	cx := s.Context
	var out []*Walkthrough
	for _, f := range cx.Repo.Files(cx.Generated.SHA, WalkthroughDir) {
		if !walkthroughFileRE.MatchString(f) {
			continue
		}
		text, _ := cx.Repo.Show(cx.Generated.SHA, f)
		w := ParseWalkthrough(text)
		w.File = f
		w.Name = strings.TrimSuffix(strings.TrimPrefix(f, WalkthroughDir+"/"), ".md")
		w.Href = WalkthroughDir + "/" + Slugify(w.Name) + "/"
		if w.Title == "" {
			w.Title = w.Name
		}
		ResolveWalkthrough(s, w)
		out = append(out, w)
	}
	sort.SliceStable(out, func(i, j int) bool { return localeLess(out[i].Title, out[j].Title) })
	return out
}

// WalkthroughsOf: those serving a view.
func WalkthroughsOf(s *Site, sn *Snapshot) []*Walkthrough {
	var out []*Walkthrough
	for _, w := range s.Walkthroughs {
		for _, v := range w.ServesViews {
			if v == sn {
				out = append(out, w)
				break
			}
		}
	}
	return out
}

// driftCounts: how many excerpts are as taken, changed, gone.
func (w *Walkthrough) driftCounts() (asTaken, changed, gone int) {
	for _, e := range w.Excerpts() {
		switch e.Drift {
		case "as taken":
			asTaken++
		case "changed":
			changed++
		case "gone":
			gone++
		}
	}
	return
}

func WalkthroughPage(s *Site, w *Walkthrough) Page {
	here := w.Href
	at := `<dd class="note">not given, so nothing can be said about how its code has moved</dd>`
	short := esc(w.At)
	if w.AtCommit != nil {
		short = esc(w.AtCommit.Short)
		at = fmt.Sprintf(`<dd><data itemprop="at" value="%s"><code>%s</code></data></dd>`, w.AtCommit.SHA, short)
	} else if w.At != "" {
		at = fmt.Sprintf(`<dd><code itemprop="at">%s</code> <span class="note">not a commit here</span></dd>`, esc(w.At))
	}
	var serves []string
	for _, f := range w.Serves {
		found := false
		for _, sn := range w.ServesViews {
			if sn.File == f {
				serves = append(serves, fmt.Sprintf(`<a rel="serves" itemprop="serves" href="%s">%s</a>`, Rel(here, sn.Href), inline(sn.Title)))
				found = true
			}
		}
		if !found {
			serves = append(serves, fmt.Sprintf(`<code>%s</code> <span class="note">not a view on this site</span>`, esc(f)))
		}
	}
	servesHTML := `<span class="note">no view: a walkthrough serves one</span>`
	if len(serves) > 0 {
		servesHTML = strings.Join(serves, ", ")
	}
	asTaken, changed, gone := w.driftCounts()
	total := len(w.Excerpts())
	drift := fmt.Sprintf(`<span itemprop="excerptCount">%d</span> excerpts`, total)
	if w.AtCommit != nil {
		drift += fmt.Sprintf(`: <span itemprop="asTaken">%d</span> as taken, <span itemprop="changed">%d</span> changed since, <span itemprop="gone">%d</span> gone`, asTaken, changed, gone)
	}
	taken := ""
	if w.Taken[0] != "" {
		taken = fmt.Sprintf(`<dt>Last written</dt><dd><data itemprop="taken" value="%s"><code>%s</code></data>, <time itemprop="takenDate" datetime="%s">%s</time></dd>`, w.Taken[0], esc(short7(w.Taken[0])), w.Taken[1], w.Taken[1])
	}

	var body []string
	n := 0
	for _, b := range w.Blocks {
		if b.Excerpt == nil {
			body = append(body, fmt.Sprintf(`<div class="prose" itemprop="prose">%s</div>`, block(b.Prose)))
			continue
		}
		n++
		e := b.Excerpt
		words, note := "", ""
		if dw := e.DriftWords(short); dw != "" {
			words = fmt.Sprintf(`<p class="drift drift-%s"><data itemprop="drift" value="%s">%s</data></p>`, strings.ReplaceAll(e.Drift, " ", "-"), e.Drift, esc(dw))
		}
		if e.Note != "" {
			note = fmt.Sprintf(`<div class="note-text" itemprop="note">%s</div>`, block(e.Note))
		}
		body = append(body, fmt.Sprintf(`<figure class="excerpt" itemprop="excerpt" itemscope id="excerpt-%d">
%s%s%s</figure>`, n, words, anchorHTML(here, nil, e.Anchor), note))
	}
	return layout(s, here, w.Title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a> · <a rel="up" href="../../">views</a></nav>
<article class="walkthrough" itemscope>
<p class="draft-label">A walkthrough: a view's long form, in teaching order, with the code it talks about drawn in at this commit. Each excerpt says whether its code is as it was when this was taken.</p>
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>File</dt><dd><code itemprop="file">%s</code></dd>
<dt>Serves</dt><dd>%s</dd>
<dt>Taken at</dt>%s
%s
<dt>Excerpts</dt><dd>%s</dd>
</dl>
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), inline(w.Title), esc(w.File), servesHTML, at, taken, drift, strings.Join(body, "\n")), "")
}

// walkthroughsHTML: on a view's page, the walkthroughs serving it, above
// its evidence: view, then walkthrough, then code.
func walkthroughsHTML(s *Site, sn *Snapshot) string {
	ws := WalkthroughsOf(s, sn)
	if len(ws) == 0 {
		return ""
	}
	var items []string
	for _, w := range ws {
		asTaken, changed, gone := w.driftCounts()
		meta := fmt.Sprintf("%d excerpts", len(w.Excerpts()))
		if w.AtCommit != nil && (changed > 0 || gone > 0) {
			meta = fmt.Sprintf("%d of %d excerpts as taken", asTaken, len(w.Excerpts()))
		}
		items = append(items, fmt.Sprintf(`<li><a rel="walkthrough" itemprop="walkthrough" href="%s">%s</a> <span class="meta">%s</span></li>`, Rel(sn.Href, w.Href), inline(w.Title), meta))
	}
	return fmt.Sprintf("<section id=\"walkthroughs\">\n<h2>Walk through it</h2>\n<p>The view's long form: the same ground in teaching order, with the code drawn in.</p>\n<ul class=\"list\">%s</ul>\n</section>", strings.Join(items, "\n"))
}
