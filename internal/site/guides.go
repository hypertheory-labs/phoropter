package site

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// Docs (kasuri, from ottoman's guides): product a person writes for readers,
// in any style, grounded from outside by the plans anchored at its passages.
// They're the markdown files at the top of docs/, and of guides/, read alike
// under its old name; the site lists them at docs/, after "Using phoropter",
// which is guide/. Each keeps its folder in its address.

const DocDir = "docs"
const GuideDir = "guides"

var docDirs = []string{DocDir, GuideDir}

var guideFileRE = regexp.MustCompile(`^(docs|guides)/[^/]+\.md$`)

type RepoGuide struct {
	File, Name, Href, Title string
	Markdown                string
	Opening                 string        // the first paragraph after the title, for a list
	Changed                 *GuideChange  // the commit that last changed it
	History                 []GuideChange // every commit that changed it, newest first
	RestsOn                 []EntryRef    // entries anchored at it, oldest first
	Since                   []EntryRef    // those added after Changed, newest first
	Passages                []Passage     // what rests on each passage, in the file's order (kasuri)
}

// Passage is one place in a doc that entries anchor at: a heading path, a
// quote, or both, and where it falls in the doc now.
type Passage struct {
	Path    []string
	Quote   string
	Line    int // 1-based, where the quote (or the heading) is now; 0 when not found
	Entries []EntryRef
}

// GuideChange is one commit that changed a guide, with the plan its trailer names.
type GuideChange struct {
	SHA, Short, Date, Subject, Plan string
}

// ReadGuides reads every guide at the site's commit.
func ReadGuides(s *Site) []*RepoGuide {
	cx := s.Context
	var out []*RepoGuide
	for _, dir := range docDirs {
		for _, f := range cx.Repo.Files(cx.Generated.SHA, dir) {
			if !guideFileRE.MatchString(f) {
				continue
			}
			text, _ := cx.Repo.Show(cx.Generated.SHA, f)
			g := &RepoGuide{File: f, Markdown: text}
			g.Name = strings.TrimSuffix(strings.TrimPrefix(f, dir+"/"), ".md")
			g.Href = dir + "/" + Slugify(g.Name) + "/"
			g.Title, g.Opening = guideTitle(text)
			if g.Title == "" {
				g.Title = g.Name
			}
			guideHistory(s, g)
			guideEntries(s, g)
			out = append(out, g)
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return localeLess(out[i].Title, out[j].Title) })
	return out
}

// guideTitle is the first heading, and the first paragraph after it.
func guideTitle(text string) (title, opening string) {
	var para []string
	for _, line := range strings.Split(text, "\n") {
		t := strings.TrimSpace(line)
		if title == "" {
			if strings.HasPrefix(t, "# ") {
				title = strings.TrimSpace(t[2:])
			}
			continue
		}
		if t == "" || strings.HasPrefix(t, "#") {
			if len(para) > 0 {
				break
			}
			continue
		}
		para = append(para, t)
	}
	return title, strings.Join(para, " ")
}

func guideHistory(s *Site, g *RepoGuide) {
	repo := s.Context.Repo
	for _, c := range repo.Log(s.Generated.SHA, g.File) {
		out, _ := repo.git("log", "-1", "--format=%s%x00%(trailers:key=Plan,valueonly,separator=%x2C )", c[0])
		subject, plan, _ := strings.Cut(strings.TrimSpace(out), "\x00")
		g.History = append(g.History, GuideChange{SHA: c[0], Short: repo.Short(c[0]), Date: c[1], Subject: subject, Plan: strings.TrimSpace(plan)})
	}
	if len(g.History) > 0 {
		g.Changed = &g.History[0]
	}
}

// guideEntries: every entry anchored at the guide rests on it; those added
// after it last changed are what's touched it since.
func guideEntries(s *Site, g *RepoGuide) {
	after := map[string]bool{}
	if g.Changed != nil {
		out, _ := s.Context.Repo.git("rev-list", g.Changed.SHA+".."+s.Generated.SHA)
		for _, h := range strings.Fields(out) {
			after[h] = true
		}
	}
	for _, p := range s.Plans {
		docs := []*Doc{&p.Doc}
		if p.AsBuilt != nil {
			docs = append(docs, p.AsBuilt)
		}
		for _, d := range docs {
			for _, e := range d.Entries {
				for _, ra := range e.Resolved {
					if ra.Target.File != g.File && !movedTo(ra, g.File) {
						continue
					}
					r := EntryRef{Plan: p, Doc: d, Entry: e}
					g.RestsOn = append(g.RestsOn, r)
					if d.Added != nil && after[d.Added.SHA] {
						g.Since = append(g.Since, r)
					}
					break
				}
			}
		}
	}
	added := func(r EntryRef) int64 {
		if r.Doc.Added == nil {
			return 0
		}
		return r.Doc.Added.Time
	}
	sort.SliceStable(g.RestsOn, func(i, j int) bool { return added(g.RestsOn[i]) < added(g.RestsOn[j]) })
	sort.SliceStable(g.Since, func(i, j int) bool { return added(g.Since[i]) > added(g.Since[j]) })
	g.Passages = passages(g)
}

// passages groups what rests on a doc by the passage each entry anchors at,
// in the order the passages fall in the doc now (kasuri). An entry anchored at
// the whole file has no passage, and stays only in RestsOn.
func passages(g *RepoGuide) []Passage {
	var out []Passage
	at := map[string]int{}
	for _, r := range g.RestsOn {
		for _, ra := range r.Entry.Resolved {
			if ra.Target.File != g.File && !movedTo(ra, g.File) {
				continue
			}
			if len(ra.Target.Path) == 0 && !ra.Anchor.HasQuote {
				continue
			}
			key := strings.Join(ra.Target.Path, "\x00") + "\x01" + ra.Anchor.Quote
			i, ok := at[key]
			if !ok {
				i = len(out)
				at[key] = i
				out = append(out, Passage{Path: ra.Target.Path, Quote: ra.Anchor.Quote, Line: passageLine(g.Markdown, ra.Target.Path, ra.Anchor.Quote)})
			}
			if n := len(out[i].Entries); n == 0 || out[i].Entries[n-1].Entry != r.Entry {
				out[i].Entries = append(out[i].Entries, r)
			}
		}
	}
	line := func(p Passage) int {
		if p.Line == 0 {
			return 1 << 30
		}
		return p.Line
	}
	sort.SliceStable(out, func(i, j int) bool { return line(out[i]) < line(out[j]) })
	return out
}

// passageLine finds a passage in the doc as it is now: the last heading of its
// path, then its quote after that (searched across line breaks, as quotes are).
func passageLine(text string, path []string, quote string) int {
	from := 0
	if len(path) > 0 {
		// A heading path names a heading as it reads, so code in it has no backticks (found in damassin).
		plain := func(h string) string { return strings.ToLower(strings.TrimSpace(strings.ReplaceAll(h, "`", ""))) }
		want := plain(path[len(path)-1])
		found := false
		off := 0
		for _, l := range strings.SplitAfter(text, "\n") {
			t := strings.TrimSpace(l)
			if strings.HasPrefix(t, "#") && plain(strings.TrimLeft(t, "#")) == want {
				from, found = off, true
				break
			}
			off += len(l)
		}
		if !found {
			return 0
		}
	}
	pos := from
	if quote != "" {
		flat := strings.Join(strings.Fields(text[from:]), " ")
		q := strings.Join(strings.Fields(quote), " ")
		i := strings.Index(flat, q)
		if i < 0 {
			return 0
		}
		// map the flattened offset back to the text
		words := len(strings.Fields(flat[:i]))
		seen := 0
		pos = len(text)
		inWord := false
		for k, c := range text[from:] {
			space := c == ' ' || c == '\n' || c == '\t' || c == '\r'
			if !space && !inWord {
				if seen == words {
					pos = from + k
					break
				}
				seen++
			}
			inWord = !space
		}
	}
	return strings.Count(text[:pos], "\n") + 1
}

// movedTo: jersey traced the anchor's lines into file at the generated
// commit, however they fared there (tussore, then mull), so a guide that was
// moved keeps every entry anchored at it.
func movedTo(ra *ResolvedAnchor, file string) bool {
	if len(ra.Views) == 0 {
		return false
	}
	t := ra.Views[len(ra.Views)-1].Trace
	return t != nil && t.File == file
}

// --- pages ---

func GuidesPage(s *Site) Page {
	here := DocDir + "/"
	var items []string
	// Phoropter's guide comes first, unless the index puts it somewhere (phoropter's own does).
	if !s.DocsNav.Has(PublishedDir+"/guide.md") && !s.DocsNav.HasHref("guide/") {
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="item help" itemprop="url" href="%s"><span itemprop="title">Using phoropter</span></a>: <span itemprop="opening">how plans are written and read here, the same on every site phoropter generates.</span></li>`, Rel(here, "guide/")))
	}
	// In the order docs/index.md gives them, then the rest by title (lisere).
	for _, g := range DocsInOrder(s) {
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a>: <span itemprop="opening">%s</span></li>`, Rel(here, g.Href), inline(g.Title), inline(firstSentence(g.Opening))))
	}
	return listPage(s, here, "Docs", "Written for readers, in any style: <code>docs/&lt;name&gt;.md</code>, and <code>guides/&lt;name&gt;.md</code> under its old name. Each is product, holding no anchors; the plans anchored at its passages ground it, and its page says what rests on each passage and what’s touched it since it last changed. In the order <code>docs/index.md</code> links them, when there is one, then the rest by title.", items, "")
}

func GuidePage(s *Site, g *RepoGuide) Page {
	return productPage(s, g, productShape{
		up: DocDir + "/", upLabel: "docs", itemprop: "guidePage",
		restsOn: "Every entry anchored at this doc, oldest first. The plan it was written after is usually the first.",
		none:    "No entry is anchored here. A doc is grounded by a plan whose entries anchor at its passages and at what makes each true.",
		body:    docBlock(g.Markdown),
	})
}

// productShape is what differs between a guide's page and a published
// thing's (percaline): both are product, read the same way.
type productShape struct {
	up, upLabel, itemprop string
	restsOn, none         string
	facts, sections       string // extra <dt>/<dd> pairs, and sections after "since"
	body                  string // the thing itself, as HTML
	bodyClass             string
}

func productPage(s *Site, g *RepoGuide, sh productShape) Page {
	here := g.Href
	changed := `<dd class="note">not in this commit’s history</dd>`
	if g.Changed != nil {
		changed = fmt.Sprintf(`<dd>%s</dd>`, guideChangeHTML(s, here, *g.Changed))
	}
	refs := func(rs []EntryRef, itemprop, none string) string {
		if len(rs) == 0 {
			return `<p class="note">` + none + `</p>`
		}
		var items []string
		for _, r := range rs {
			items = append(items, `<li>`+entryLink(here, itemprop, "", r)+`</li>`)
		}
		return `<ul class="list">` + strings.Join(items, "\n") + `</ul>`
	}
	var hist []string
	for _, c := range g.History {
		hist = append(hist, `<li itemprop="change" itemscope>`+guideChangeHTML(s, here, c)+`</li>`)
	}
	body := h1RE.ReplaceAllString(sh.body, "") // the page's own h1 is the title
	body = docLinks(s, here, g.File, body)
	pager, nav := docsNavHTML(s, here, g.File)
	class := sh.bodyClass
	if class == "" {
		class = "guide-text"
	}
	return layout(s, here, g.Title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s</a> › <a rel="up" href="%s">%s</a></nav>
<article itemscope itemprop="%s">
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>File</dt><dd><code itemprop="file">%s</code></dd>
<dt>Last changed</dt>%s%s
</dl>
<section id="rests-on"><h2>What it rests on</h2>
<p class="meta">%s</p>
%s
</section>
<section id="since"><h2>Since it last changed</h2>
<p class="meta">Entries added after its last change that anchor at it. Whether it still holds is a person’s call.</p>
%s
</section>%s%s%s
<div class="%s">
%s
</div>%s%s
<section id="history"><h2>History</h2>
<p class="meta">Every commit that changed it, newest first, with the plan its <code>Plan:</code> trailer names. A change with none was unplanned, which is fine for wording, and worth a look if what it claims changed.</p>
<ul class="list">%s</ul>
</section>
</article>`, Rel(here, ""), esc(s.RepoName), Rel(here, sh.up), sh.upLabel, sh.itemprop, inline(g.Title), esc(g.File), changed, sh.facts,
		sh.restsOn, refs(g.RestsOn, "restsOn", sh.none),
		refs(g.Since, "since", "Nothing since."), passagesHTML(here, g), sh.sections, onThisPageHTML(body), class, body, pager, nav, strings.Join(hist, "\n")), "")
}

// passagesHTML: what rests on each passage, in the doc's order (kasuri).
func passagesHTML(here string, g *RepoGuide) string {
	if len(g.Passages) == 0 {
		return ""
	}
	var items []string
	for i, p := range g.Passages {
		var where []string
		if len(p.Path) > 0 {
			where = append(where, fmt.Sprintf(`<span itemprop="heading">%s</span>`, esc(strings.Join(p.Path, " › "))))
		}
		if p.Quote != "" {
			where = append(where, fmt.Sprintf(`<q itemprop="quote">%s</q>`, esc(p.Quote)))
		}
		line := `<span class="note">not found in it now</span>`
		if p.Line > 0 {
			line = fmt.Sprintf(`<span class="meta">line <data itemprop="line" value="%d">%d</data></span>`, p.Line, p.Line)
		}
		var es []string
		for _, r := range p.Entries {
			es = append(es, `<li>`+entryLink(here, "passageEntry", "", r)+`</li>`)
		}
		items = append(items, fmt.Sprintf(`<li itemprop="passage" itemscope id="passage-%d">%s %s
<ul class="list">%s</ul></li>`, i+1, strings.Join(where, " "), line, strings.Join(es, "\n")))
	}
	return fmt.Sprintf(`
<section id="passages"><h2>Passage by passage</h2>
<p class="meta">Each passage an entry anchors at, in the order it falls in the file now, with the entries resting on it. A passage no longer found has moved or gone; the entries say what it claimed.</p>
<ol class="list">%s</ol>
</section>`, strings.Join(items, "\n"))
}

func guideChangeHTML(s *Site, here string, c GuideChange) string {
	plan := `<span class="note">no plan</span>`
	if c.Plan != "" {
		plan = fmt.Sprintf(`<code itemprop="plan">%s</code>`, esc(c.Plan))
		for _, p := range s.Plans {
			if p.Doc.File == c.Plan {
				plan = fmt.Sprintf(`<a itemprop="plan" href="%s">%s</a>`, Rel(here, p.Doc.Href), esc(p.Name))
			}
		}
	}
	return fmt.Sprintf(`<data itemprop="commit" value="%s"><code>%s</code></data> <time itemprop="date" datetime="%s">%s</time> “<span itemprop="subject">%s</span>”, %s`, c.SHA, esc(c.Short), esc(c.Date), esc(c.Date), esc(c.Subject), plan)
}
