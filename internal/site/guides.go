package site

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// Guides (ottoman): how we do something here, in the present tense, graduated
// from a view by a plan. They're the markdown files in guides/, at the root, and
// the site serves them at guides/, after "Using phoropter", which is guide/.

const GuideDir = "guides"

var guideFileRE = regexp.MustCompile(`^guides/[^/]+\.md$`)

type RepoGuide struct {
	File, Name, Href, Title string
	Markdown                string
	Opening                 string        // the first paragraph after the title, for a list
	Changed                 *GuideChange  // the commit that last changed it
	History                 []GuideChange // every commit that changed it, newest first
	RestsOn                 []EntryRef    // entries anchored at it, oldest first
	Since                   []EntryRef    // those added after Changed, newest first
}

// GuideChange is one commit that changed a guide, with the plan its trailer names.
type GuideChange struct {
	SHA, Short, Date, Subject, Plan string
}

// ReadGuides reads every guide at the site's commit.
func ReadGuides(s *Site) []*RepoGuide {
	cx := s.Context
	var out []*RepoGuide
	for _, f := range cx.Repo.Files(cx.Generated.SHA, GuideDir) {
		if !guideFileRE.MatchString(f) {
			continue
		}
		text, _ := cx.Repo.Show(cx.Generated.SHA, f)
		g := &RepoGuide{File: f, Markdown: text}
		g.Name = strings.TrimSuffix(strings.TrimPrefix(f, GuideDir+"/"), ".md")
		g.Href = GuideDir + "/" + Slugify(g.Name) + "/"
		g.Title, g.Opening = guideTitle(text)
		if g.Title == "" {
			g.Title = g.Name
		}
		guideHistory(s, g)
		guideEntries(s, g)
		out = append(out, g)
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
	here := GuideDir + "/"
	items := []string{fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="item help" itemprop="url" href="%s"><span itemprop="title">Using phoropter</span></a>: <span itemprop="opening">how plans are written and read here, the same on every site phoropter generates.</span></li>`, Rel(here, "guide/"))}
	for _, g := range s.Guides {
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a>: <span itemprop="opening">%s</span></li>`, Rel(here, g.Href), inline(g.Title), inline(firstSentence(g.Opening))))
	}
	return listPage(s, here, "Guides", "How we do things here, in the present tense: <code>guides/&lt;name&gt;.md</code>. Each graduated from a view by a plan, and says what it rests on and what’s touched it since it last changed. The first is phoropter’s own.", items, "")
}

func GuidePage(s *Site, g *RepoGuide) Page {
	return productPage(s, g, productShape{
		up: GuideDir + "/", upLabel: "guides", itemprop: "guidePage",
		restsOn: "Every entry anchored at this guide, oldest first. The plan that graduated it is usually the first.",
		none:    "No entry is anchored here. A guide graduates from a view by a plan anchored at it.",
		body:    block(g.Markdown),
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
</section>%s
<div class="%s">
%s
</div>
<section id="history"><h2>History</h2>
<p class="meta">Every commit that changed it, newest first, with the plan its <code>Plan:</code> trailer names. A change with none was unplanned, which is fine for wording, and worth a look if what it claims changed.</p>
<ul class="list">%s</ul>
</section>
</article>`, Rel(here, ""), esc(s.RepoName), Rel(here, sh.up), sh.upLabel, sh.itemprop, inline(g.Title), esc(g.File), changed, sh.facts,
		sh.restsOn, refs(g.RestsOn, "restsOn", sh.none),
		refs(g.Since, "since", "Nothing since."), sh.sections, class, body, strings.Join(hist, "\n")), "")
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
