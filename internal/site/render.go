package site

import (
	"bytes"
	"fmt"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/extension"
	"github.com/yuin/goldmark/parser"
	"github.com/yuin/goldmark/renderer/html"
	"github.com/yuin/goldmark/util"
)

// The HTML is the API: what a person sees and what an agent fetches are the
// same pages. Structure is carried by rel links and microdata, whose names the
// profile page defines.

type Page struct {
	Href, Title, HTML string
}

type Guide struct {
	Markdown, Version string
	About             string        // what phoropter is, served at about/ (dornick)
	Docs              []EmbeddedDoc // phoropter's docs on working this way, every site's (damassin)
}

func RenderSite(s *Site, guide Guide) []Page {
	defer timed("RenderSite: every page's HTML")()
	addFromPhoropter(s, guide)
	about := aboutPage(s, guide)
	var fromPhoropter []Page
	for _, d := range guide.Docs {
		switch d.Name {
		case "guide":
			continue
		case "what-phoropter-is":
			about = fromPhoropterPage(s, guide, d)
		default:
			fromPhoropter = append(fromPhoropter, fromPhoropterPage(s, guide, d))
		}
	}
	pages := []Page{home(s), profile(s), guidePage(s, guide), about, plansPage(s), guessesPage(s), deferredPage(s),
		placesPage(s, "files/", "file", "Files", "Every file a plan points at, each with a page listing the entries anchored there.", "No plan points at a file."),
		placesPage(s, "symbols/", "symbol", "Symbols", "Every symbol a plan points at, each with a page listing the entries anchored there.", "No plan points at a symbol.")}
	for _, p := range s.Plans {
		pages = append(pages, planPage(s, p))
		if p.AsBuilt != nil {
			pages = append(pages, asBuiltPage(s, p, p.AsBuilt))
		}
	}
	for _, pl := range s.Places {
		pages = append(pages, placePage(s, pl))
	}
	pages = append(pages, SnapshotsPage(s))
	for _, sn := range s.Snapshots {
		pages = append(pages, SnapshotPage(s, sn))
	}
	pages = append(pages, fromPhoropter...)
	pages = append(pages, GuidesPage(s))
	for _, g := range s.Guides {
		pages = append(pages, GuidePage(s, g))
	}
	pages = append(pages, PublishedListPage(s))
	for _, p := range s.Published {
		pages = append(pages, PublishedPage(s, p))
	}
	pages = append(pages, AdoptedListPage(s))
	for _, a := range s.Adopted {
		pages = append(pages, AdoptedPage(s, a))
	}
	return pages
}

// --- pages ---

// welcomeStart is the empty home page's next step (sateen). The dev server
// swaps it for welcomeDraft when a draft is up, since init would refuse then.
const welcomeStart = `<p>To start, run <code>phoropter init</code> in this repository. It writes your first plan, “How we work here,” as a draft for you and your agent to work through.</p>`

func welcomeDraft(href string) string {
	return fmt.Sprintf(`<p>Your first plan is a draft: <a href="%s">read it at <code>draft/</code></a>, annotate what you'd change, and work it through with your agent.</p>`, href)
}

// planItem and placeItem are one plan or place in a list, the same wherever
// they're listed (calico): the home page's recent plans, and the full lists.
func planItem(here string, p *Plan) string {
	asBuilt, revisits := "", ""
	if p.AsBuilt != nil {
		asBuilt = fmt.Sprintf(`, with <a rel="as-built" itemprop="asBuilt" href="%s">an as-built</a>`, Rel(here, p.AsBuilt.Href))
	}
	if p.Revisits != nil {
		revisits = fmt.Sprintf(`, revisits <a rel="revisits" itemprop="revisits" href="%s">%s</a>`, Rel(here, p.Revisits.Href), esc(p.Revisits.Name))
	}
	return fmt.Sprintf(`<li itemprop="plan" itemscope>
  <a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a>
  <span class="meta"><span itemprop="name">%s</span>, %s, base %s, %s%s%s</span>
</li>`, Rel(here, p.Href), inline(p.Doc.Doc.Title), esc(p.Name), whenHTML(p), baseHTML(p), entryCount(len(p.Doc.Entries)), asBuilt, revisits)
}

func placeItem(here string, pl *Place) string {
	return fmt.Sprintf(`<li itemprop="place" itemscope>
  <a rel="item" itemprop="url" href="%s"><code itemprop="name">%s</code></a>
  <span class="meta"><span itemprop="kind">%s</span>, %s</span>
</li>`, Rel(here, pl.Href), esc(pl.Label), pl.Kind, entryCount(len(pl.Refs)))
}

// recentPlans are the plans of the most recent day with a plan, and of any
// day within a week of it, newest first. With no dated plan, the newest one.
func recentPlans(s *Site) []*Plan {
	var latest time.Time
	for _, p := range s.Plans {
		if d, err := time.Parse("2006-01-02", p.Date); err == nil && d.After(latest) {
			latest = d
		}
	}
	var recent []*Plan
	for i := len(s.Plans) - 1; i >= 0; i-- {
		p := s.Plans[i]
		d, err := time.Parse("2006-01-02", p.Date)
		if latest.IsZero() || err == nil && !d.Before(latest.AddDate(0, 0, -7)) {
			recent = append(recent, p)
		}
		if latest.IsZero() {
			break
		}
	}
	sort.SliceStable(recent, func(i, j int) bool { return recent[i].Date > recent[j].Date })
	return recent
}

func home(s *Site) Page {
	here := ""
	title := fmt.Sprintf("%s at %s", s.RepoName, s.Generated.Short)
	if len(s.Plans) == 0 {
		return layout(s, here, title, fmt.Sprintf(`
<h1>%s</h1>
<div class="welcome"><p>No plans here yet. That's how every repository starts.</p>
`+welcomeStart+`
<p>A plan is a markdown file in <code>plans/</code>, written before the work: what you decided, what you turned down, and what you're guessing, each with its reason. <a href="%s">The guide</a> says how, starting with “Write the plan.”</p>
<p>When you want to think one through first, put a draft at <code>drafts/plan.draft.md</code>. While <code>phoropter</code> is serving, it's shown at <code>draft/</code>.</p></div>
<div itemscope>
<p>The <a rel="index" href="%s">plans</a>, <a rel="index" href="%s">files</a>, and <a rel="index" href="%s">symbols</a> plans point at are listed in full when there are some.</p>
</div>`, esc(title), Rel(here, "guide/"), Rel(here, "plans/"), Rel(here, "files/"), Rel(here, "symbols/")), "")
	}
	var recent []string
	for _, p := range recentPlans(s) {
		recent = append(recent, planItem(here, p))
	}
	files, symbols := 0, 0
	for _, pl := range s.Places {
		if pl.Kind == "symbol" {
			symbols++
		} else {
			files++
		}
	}
	guesses := len(Streams(s))
	// sharkskin: the home faces outward. What this is (docs/index.md, or the
	// README's opening), its docs, what's been decided lately, and then every
	// list as one row, for whoever already knows the record.
	return layout(s, here, title, fmt.Sprintf(`
<h1>%s</h1>
<div class="orientation">
%s</div>
<div itemscope>
<section id="docs">
<h2>Start here</h2>
%s
</section>
<section>
<h2>Decided lately</h2>
<ul class="list">%s</ul>
<p>All <a rel="index" href="%s">%d plans</a>, oldest first.</p>
</section>
<section>
<nav aria-label="Everything, listed" class="everything">
<h2>Everything, listed</h2>
<p class="meta">This is <strong>%s</strong> read through its plans, at commit <code>%s</code>, generated from git; nothing here is written to. The <a rel="help" href="%s">guide</a> says how plans are written, and the <a href="%s">profile</a> defines every link relation and microdata property on these pages.</p>
<ul class="row">
%s
%s
%s
%s
%s
%s
%s
%s
%s</ul>
</nav>
<h3>From a terminal</h3>
<ul>
<li><code>phoropter affected &lt;file&gt;</code> lists every entry anchored in a file, symbols included.</li>
<li><code>phoropter affected --since &lt;ref&gt;</code> lists the entries a change touches.</li>
</ul>
</section>
</div>`, esc(title), openingHTML(s), homeDocs(s, here), strings.Join(recent, "\n"), Rel(here, "plans/"), len(s.Plans),
		esc(s.RepoName), esc(s.Generated.Short), Rel(here, "guide/"), Rel(here, "profile/"),
		listItem(here, "docs/", "docs", "Written for readers, each grounded by the plans anchored at it, phoropter’s own guide first", len(s.Guides)+1, "doc", "docs"),
		listItem(here, "snapshots/", "views", "The current view on each topic, each kept as a snapshot, with how far behind it is", len(s.Snapshots), "view", "views"),
		listItem(here, "plans/", "plans", "Every plan, oldest first, in the order they were added", len(s.Plans), "plan", "plans"),
		listItem(here, "guesses/", "guesses", "Every guess as a stream: what was guessed, restated and answered", guesses, "stream", "streams"),
		listItem(here, "deferred/", "deferred", "Everything put off rather than refused, as a stream: standing, taken up, or let go", len(Deferrals(s)), "deferral", "deferrals"),
		listItem(here, "published/", "published", "Product promised to others, which other repositories may take on", len(s.Published), "thing", "things"),
		listItem(here, "adopted/", "adopted", "Copies of what other repositories publish, each from one commit", len(s.Adopted), "copy", "copies"),
		listItem(here, "files/", "files", "Each file plans point at, with the entries anchored in it", files, "file", "files"),
		listItem(here, "symbols/", "symbols", "Each symbol plans point at, with the entries anchored at it", symbols, "symbol", "symbols")), "")
}

// openingHTML is what the site is, in the team's words (sharkskin): the
// opening of docs/index.md, up to its first ## heading, when there is one,
// and the README's opening otherwise.
func openingHTML(s *Site) string {
	for _, g := range s.Guides {
		if g.File != DocDir+"/index.md" {
			continue
		}
		md := g.Markdown
		rest := false
		if i := strings.Index(md, "\n## "); i >= 0 {
			md, rest = md[:i], true
		}
		body := strings.TrimSpace(h1RE.ReplaceAllString(block(md), ""))
		more := ""
		if rest {
			more = fmt.Sprintf(` <a href="%s">Read the rest</a>.`, Rel("", g.Href))
		}
		return fmt.Sprintf("<blockquote class=\"readme\">%s</blockquote>\n<p class=\"meta\">From <a href=\"%s\"><code>%s</code></a>.%s</p>\n", body, Rel("", g.Href), esc(g.File), more)
	}
	return readmeHTML(s)
}

// homeDocs is the docs, each with its first sentence, the repository's own
// first and phoropter's two last (sharkskin).
const homeMaxDocs = 20

func homeDocs(s *Site, here string) string {
	var items []string
	for _, g := range DocsInOrder(s) {
		if g.File == DocIndexFile {
			continue
		}
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a itemprop="url" href="%s"><span itemprop="title">%s</span></a>: <span itemprop="opening">%s</span></li>`, Rel(here, g.Href), inline(g.Title), inline(firstSentence(g.Opening))))
	}
	more := ""
	if len(items) > homeMaxDocs {
		more = fmt.Sprintf(`<p>All <a href="%s">%d docs</a>.</p>`, Rel(here, DocDir+"/"), len(items)+2)
		items = items[:homeMaxDocs]
	}
	// Phoropter's two last, unless the index puts them somewhere (phoropter's own does).
	if !s.DocsNav.Has(PublishedDir+"/what-phoropter-is.md") && !s.DocsNav.HasHref("about/") {
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="about" itemprop="url" href="%s"><span itemprop="title">What phoropter is</span></a>: <span itemprop="opening">what the tool serving these pages is for, and what it isn’t.</span></li>`, Rel(here, "about/")))
	}
	if !s.DocsNav.Has(PublishedDir+"/guide.md") && !s.DocsNav.HasHref("guide/") {
		items = append(items, fmt.Sprintf(`<li itemprop="guide" itemscope><a rel="help" itemprop="url" href="%s"><span itemprop="title">Using phoropter</span></a>: <span itemprop="opening">how plans are written and read, the same on every site.</span></li>`, Rel(here, "guide/")))
	}
	return `<ul class="list">` + strings.Join(items, "\n") + `</ul>` + more
}

// listItem is one of the full lists, with how many it holds (chintz).
func listItem(here, href, name, what string, n int, one, many string) string {
	word := many
	if n == 1 {
		word = one
	}
	return fmt.Sprintf(`<li itemprop="list" itemscope><a rel="index" itemprop="url" href="%s" title="%s"><span itemprop="title">%s</span></a> <span class="meta">(<data itemprop="count" value="%d">%d %s</data>)</span></li>`, Rel(here, href), esc(what), name, n, n, word)
}

var (
	mdLinkRE  = regexp.MustCompile(`\[([^\]]+)\]\(([^)\s]+)\)`)
	readmeRE  = regexp.MustCompile(`(?i)^readme(\.md|\.markdown)?$`)
	proseOpen = regexp.MustCompile("^[\\p{L}`*_\"“‘(]")
)

// readmeHTML is the project in its own words: the first paragraph of the
// README at the root, as GitHub finds it, quoted (chintz). Links to
// anything but a URL keep only their text, since the README's relative
// links mean nothing on these pages. A README that opens with something
// other than prose after its headings (a badge, HTML, a list) gives nothing.
func readmeHTML(s *Site) string {
	cx := s.Context
	out, _ := cx.Repo.git("ls-tree", "--name-only", cx.Generated.SHA)
	file := ""
	for _, f := range strings.Split(out, "\n") {
		if readmeRE.MatchString(f) && (file == "" || strings.HasSuffix(strings.ToLower(f), ".md")) {
			file = f
		}
	}
	if file == "" {
		return ""
	}
	text, ok := cx.Repo.Show(cx.Generated.SHA, file)
	if !ok {
		return ""
	}
	// Paragraphs, until the first that doesn't end with a colon (pongee): a
	// colon promises what follows, so the front door doesn't stop there.
	var paras [][]string
	var para []string
	for _, line := range strings.Split(strings.ReplaceAll(text, "\r\n", "\n"), "\n") {
		t := strings.TrimSpace(line)
		if len(para) == 0 && (t == "" || (len(paras) == 0 && strings.HasPrefix(t, "#"))) {
			continue
		}
		if t != "" {
			para = append(para, t)
			continue
		}
		paras = append(paras, para)
		done := !strings.HasSuffix(para[len(para)-1], ":")
		para = nil
		if done {
			break
		}
	}
	if len(para) > 0 {
		paras = append(paras, para)
	}
	if len(paras) == 0 || !proseOpen.MatchString(paras[0][0]) {
		return ""
	}
	var ps []string
	for _, pl := range paras {
		if !proseOpen.MatchString(pl[0]) {
			break
		}
		p := mdLinkRE.ReplaceAllStringFunc(strings.Join(pl, " "), func(m string) string {
			sm := mdLinkRE.FindStringSubmatch(m)
			if strings.HasPrefix(sm[2], "http://") || strings.HasPrefix(sm[2], "https://") {
				return m
			}
			return sm[1]
		})
		ps = append(ps, "<p>"+inline(p)+"</p>")
	}
	what := "its first paragraph"
	if len(ps) > 1 {
		what = "its opening"
	}
	return fmt.Sprintf("<blockquote class=\"readme\">%s</blockquote>\n<p class=\"meta\">From <code>%s</code>, %s.</p>\n", strings.Join(ps, ""), esc(file), what)
}

func snapshotCount(n int) string {
	if n == 1 {
		return "1 snapshot"
	}
	return fmt.Sprintf("%d snapshots", n)
}

// listPage is one of the full lists the home page links with rel="index":
// every plan, every file, or every symbol (calico).
func listPage(s *Site, here, title, intro string, items []string, none string) Page {
	list := `<p>` + none + `</p>`
	if len(items) > 0 {
		list = `<ul class="list">` + strings.Join(items, "\n") + `</ul>`
	}
	return layout(s, here, title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a></nav>
<h1>%s</h1>
<p>%s</p>
<div itemscope>
%s
</div>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), esc(title), intro, list), "")
}

func plansPage(s *Site) Page {
	here := "plans/"
	var items []string
	for _, p := range s.Plans {
		items = append(items, planItem(here, p))
	}
	return listPage(s, here, "Plans", "Every plan here, oldest first, in the order they were added.", items, "No plans here yet.")
}

// guessesPage is every guess as a stream (moire): what was guessed, each
// later guess that restated it, and each answer, oldest first within a
// stream, newest first guess first. No ages: it's history, not a backlog.
func guessesPage(s *Site) Page {
	here := "guesses/"
	var items []string
	for _, st := range Streams(s) {
		f := st.First
		where := `<span class="note">no answer yet</span>`
		if st.Verdict != "" {
			where = fmt.Sprintf(`<strong class="verdict verdict-%s" itemprop="verdict">%s</strong>`, strings.Replace(st.Verdict, " ", "-", 1), st.Verdict)
		}
		var events []string
		for _, ev := range st.Events {
			r := ev.Ref
			url := fmt.Sprintf(`%s#%s`, Rel(here, r.Doc.Href), r.Entry.Slug)
			date := ""
			if r.Plan.Date != "" && ev.Kind != "answered" {
				date = fmt.Sprintf(` <time itemprop="date" datetime="%s">%s</time>`, r.Plan.Date, r.Plan.Date)
			}
			var line string
			switch ev.Kind {
			case "guessed":
				line = fmt.Sprintf(`<span itemprop="kind">guessed</span> in <a itemprop="url" href="%s"><span itemprop="plan">%s</span></a>%s`, url, esc(r.Plan.Name), date)
			case "restated":
				line = fmt.Sprintf(`<span itemprop="kind">restated</span> in <a itemprop="url" href="%s"><span itemprop="plan">%s</span></a>%s`, url, esc(r.Plan.Name), date)
				if r.Entry.Title != f.Entry.Title {
					line += fmt.Sprintf(`, as “%s”`, inline(r.Entry.Title))
				}
				for _, j := range ev.Joins {
					line += fmt.Sprintf(`; it also restates <a href="%s#%s">%s</a> <span class="meta">in %s</span>`, Rel(here, j.Doc.Href), j.Entry.Slug, inline(j.Entry.Title), esc(j.Plan.Name))
				}
			case "answered":
				line = fmt.Sprintf(`<span itemprop="kind">answered</span> in <a itemprop="url" href="%s"><span itemprop="plan">%s</span>’s as-built</a>: %s`, url, esc(r.Plan.Name), verdictHTML(r.Entry))
			}
			events = append(events, `<li itemprop="event" itemscope>`+line+`</li>`)
		}
		items = append(items, fmt.Sprintf(`<li itemprop="guessStream" itemscope><p><a itemprop="url" href="%s#%s"><span itemprop="title">%s</span></a> <span class="meta">in <span itemprop="plan">%s</span></span>: %s</p>
<ol class="events">%s</ol></li>`, Rel(here, f.Doc.Href), f.Entry.Slug, inline(f.Entry.Title), esc(f.Plan.Name), where, strings.Join(events, "\n")))
	}
	list := `<p>No plan here has a guess yet.</p>`
	if len(items) > 0 {
		list = `<h2>Every guess</h2>
<ul class="list">` + strings.Join(items, "\n") + `</ul>`
	}
	return layout(s, here, "Guesses", fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a></nav>
<h1>Guesses</h1>
<p>Every guess, answered or not. Each is a stream: the guess, each later guess that restated it (anchored at it), and each answer, in the order the plans were added. The last answer is where it stands. Newest first guess first.</p>
<div itemscope>
<section id="open">
<h2>Open</h2>
<p>Unanswered, or answered “not tested”: what later work might test. Newest plan first, each once, by the guess that started it (on the home page until sharkskin).</p>
%s
</section>
%s
</div>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), openGuesses(s, here), list), "")
}

// openGuesses: each open stream once, by its first guess, whose page shows the
// rest (moire; on the home until sharkskin).
func openGuesses(s *Site, here string) string {
	var open []string
	for _, st := range Streams(s) {
		f := st.First
		if openGuess(f.Entry) {
			open = append(open, fmt.Sprintf(`<li itemprop="openGuess" itemscope><a itemprop="url" href="%s#%s"><span itemprop="title">%s</span></a> <span class="meta">in <span itemprop="plan">%s</span></span></li>`, Rel(here, f.Doc.Href), f.Entry.Slug, inline(f.Entry.Title), esc(f.Plan.Name)))
		}
	}
	if len(open) == 0 {
		return `<p>None: every guess here has been answered with a verdict.</p>`
	}
	return `<ul class="list">` + strings.Join(open, "\n") + `</ul>`
}

func placesPage(s *Site, here, kind, title, intro, none string) Page {
	var items []string
	for _, pl := range s.Places {
		if pl.Kind == kind {
			items = append(items, placeItem(here, pl))
		}
	}
	return listPage(s, here, title, intro, items, none)
}

func planPage(s *Site, p *Plan) Page {
	here := p.Href
	asBuilt := ""
	if p.AsBuilt != nil {
		asBuilt = fmt.Sprintf(`<dt>As built</dt><dd><a rel="as-built" itemprop="asBuilt" href="%s">%s</a></dd>`, Rel(here, p.AsBuilt.Href), esc(p.AsBuilt.File))
	}
	cart := ""
	if v, ok := p.Doc.Doc.FM("cart"); ok {
		cart = fmt.Sprintf(`<dt>Cart</dt><dd itemprop="cart">%s</dd>`, esc(v))
	}
	intro := ""
	if p.Doc.Doc.Intro != "" {
		intro = fmt.Sprintf(`<div class="intro" itemprop="intro">%s</div>`, block(p.Doc.Doc.Intro))
	}
	return layout(s, here, p.Doc.Doc.Title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a></nav>
<article itemscope>
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>Name</dt><dd itemprop="name">%s</dd>
%s
<dt>Date</dt><dd>%s</dd>
<dt>Base</dt><dd>%s</dd>
<dt>File</dt><dd><code itemprop="file">%s</code></dd>
%s
%s
%s
</dl>
%s
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), inline(p.Doc.Doc.Title), esc(p.Name), cart, whenHTML(p), baseHTML(p), esc(p.File), asBuilt, revisitsHTML(here, p), frontmatterRest(p.Doc.Doc, "cart", "base", "revisits"), intro, entries(here, &p.Doc, "")), "")
}

func asBuiltPage(s *Site, p *Plan, d *Doc) Page {
	here := d.Href
	head := ""
	if d.Before != nil {
		head = fmt.Sprintf(`<dt>Head</dt><dd><data itemprop="head" value="%s"><code>%s</code></data></dd>`, d.Before.SHA, esc(d.Before.Short))
	} else if d.BeforeText != "" {
		head = fmt.Sprintf(`<dt>Head</dt><dd itemprop="head">%s</dd>`, esc(d.BeforeText))
	}
	intro := ""
	if d.Doc.Intro != "" {
		intro = fmt.Sprintf(`<div class="intro" itemprop="intro">%s</div>`, block(d.Doc.Intro))
	}
	return layout(s, here, d.Doc.Title, fmt.Sprintf(`
<nav><a rel="up" href="%s">%s</a></nav>
<article itemscope>
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>Plan</dt><dd><a rel="up" itemprop="plan" href="%s">%s</a></dd>
%s
<dt>File</dt><dd><code itemprop="file">%s</code></dd>
%s
</dl>
%s
%s
</article>`, Rel(here, p.Href), inline(p.Doc.Doc.Title), inline(d.Doc.Title), Rel(here, p.Href), esc(p.File), head, esc(d.File), frontmatterRest(d.Doc, "head"), intro, entries(here, d, "")), "")
}

func entries(here string, d *Doc, _ string) string {
	var out []string
	for _, e := range d.Entries {
		out = append(out, entryHTML(here, d, e))
	}
	return strings.Join(out, "\n")
}

func placePage(s *Site, pl *Place) Page {
	here := pl.Href
	location := ""
	if def := pl.Definition; def != nil {
		location = fmt.Sprintf(`<dt>At %s</dt><dd><code itemprop="file">%s</code>, lines <span itemprop="startLine">%d</span>–<span itemprop="endLine">%d</span></dd>`, esc(s.Generated.Short), esc(def.File), def.StartLine, def.EndLine)
	} else if pl.Kind == "symbol" {
		location = fmt.Sprintf(`<dt>At %s</dt><dd>not in the index</dd>`, esc(s.Generated.Short))
	}
	var refs []string
	for _, r := range pl.Refs {
		kind := ""
		if r.Entry.Kind != "" {
			kind = fmt.Sprintf(`<span itemprop="kind">%s</span>: `, esc(r.Entry.Kind))
		}
		ab := ""
		if r.Doc != &r.Plan.Doc {
			ab = " (as-built)"
		}
		isNew := ""
		if r.Anchor.IsNew {
			isNew = `, new<meta itemprop="new" content="true">`
		}
		refs = append(refs, fmt.Sprintf(`<li itemprop="anchoredBy" itemscope>
  <a rel="anchored-by" itemprop="url" href="%s#%s">%s<span itemprop="title">%s</span></a>
  <span class="meta">in <span itemprop="plan">%s</span>, %s%s%s</span>
  <code class="where" itemprop="where">%s</code>
</li>`, Rel(here, r.Doc.Href), r.Entry.Slug, kind, inline(r.Entry.Title), esc(r.Plan.Name), whenHTML(r.Plan), ab, isNew, esc(r.Anchor.Where)))
	}
	code := ""
	if pl.Code != nil {
		code = fmt.Sprintf(`<div class="view">%s</div>`, hunkHTML(*pl.Code))
	}
	label := "Path"
	if pl.Kind == "symbol" {
		label = "Symbol"
	}
	return layout(s, here, pl.Label, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s at %s</a></nav>
<article itemscope>
<h1><code itemprop="name">%s</code></h1>
<dl class="facts">
<dt>Kind</dt><dd itemprop="kind">%s</dd>
<dt>%s</dt><dd><code itemprop="%s">%s</code></dd>
%s
</dl>
%s
<h2>Plans anchored here</h2>
<ul class="list">%s</ul>
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), esc(pl.Label), pl.Kind, label, pl.Kind, esc(pl.Full), location, code, strings.Join(refs, "\n")), "")
}

var h1RE = regexp.MustCompile(`(?s)<h1[^>]*>(.*?)</h1>`)

// guidePage is the same guide on every site. Its own links are relative to guide/.
func guidePage(s *Site, g Guide) Page {
	here := "guide/"
	h := block(g.Markdown)
	title := "Guide"
	if m := h1RE.FindStringSubmatch(h); m != nil {
		title = m[1]
	}
	version := fmt.Sprintf(`<p class="meta">From phoropter, %s. It describes the tool, so it’s the same on every site phoropter generates.</p>`, esc(g.Version))
	h = strings.Replace(h, "</h1>", "</h1>\n"+version, 1)
	h = embeddedLinks(here, h, g.Docs)
	return layout(s, here, title, fmt.Sprintf(`
<nav><a href="%s">%s at %s</a></nav>
<article class="guide">
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), h), "")
}

// aboutPage is "What phoropter is" (dornick): published, and like the guide
// served by every site from the binary that built it, at about/.
func aboutPage(s *Site, g Guide) Page {
	here := "about/"
	md := g.About
	if md == "" {
		md = "# What phoropter is\n\nThis phoropter was built without it.\n"
	}
	h := block(md)
	title := "What phoropter is"
	if m := h1RE.FindStringSubmatch(h); m != nil {
		title = m[1]
	}
	version := fmt.Sprintf(`<p class="meta">From phoropter, %s. It describes the tool, so it’s the same on every site phoropter generates; the <a rel="help" href="%s">guide</a> is how plans are written.</p>`, esc(g.Version), Rel(here, "guide/"))
	h = strings.Replace(h, "</h1>", "</h1>\n"+version, 1)
	return layout(s, here, title, fmt.Sprintf(`
<nav><a href="%s">%s at %s</a></nav>
<article class="guide">
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), h), "")
}

// DraftPage is the one draft, rendered per request by the dev server (loden).
// It says it's the working tree, not a commit; its anchors still resolve at
// commits.
func DraftPage(s *Site, d *Draft) Page {
	here := "draft/"
	p := d.Plan
	at := d.ReadAt.UTC().Format("2006-01-02T15:04:05.000Z")
	header := fmt.Sprintf(`Draft, not committed: <code itemprop="file">%s</code> in <span itemprop="repository">%s</span>,
read at <time itemprop="readAt" datetime="%s">%s UTC</time>
<span class="meta">sha256 <data itemprop="sha256" value="%s">%s</data>; anchors at <data itemprop="commit" value="%s">%s</data></span>`, esc(p.File), esc(s.RepoName), at, at[11:19], d.SHA256, d.SHA256[:12], s.Generated.SHA, esc(s.Generated.Short))
	var anns []Annotation
	if d.Notes != nil {
		anns = d.Notes.Annotations
	}
	extras := func(key string) string {
		var b strings.Builder
		for _, pr := range d.Prompts[key] {
			if b.Len() > 0 {
				b.WriteString("\n")
			}
			b.WriteString(promptHTML(pr))
		}
		var notes []string
		for _, a := range anns {
			if a.Found && a.At == key {
				notes = append(notes, AnnotationHTML(a))
			}
		}
		return b.String() + strings.Join(notes, "\n")
	}
	var top []string
	for _, a := range anns {
		if !a.HasQuote || !a.Found {
			top = append(top, AnnotationHTML(a))
		}
	}
	notesFact := `<dt>Notes</dt><dd class="note">none yet</dd>`
	if d.Notes != nil {
		notesFact = fmt.Sprintf(`<dt>Notes</dt><dd><code>plan.draft.notes.md</code>, sha256 <data itemprop="notesSha256" value="%s">%s</data>%s</dd>`, d.Notes.SHA256, d.Notes.SHA256[:12], notesAnnotate(d))
	}
	title := p.Doc.Doc.Title
	if title == "" {
		title = "Draft"
	}
	h1 := p.Doc.Doc.Title
	if h1 == "" {
		h1 = "Untitled draft"
	}
	intro := ""
	if p.Doc.Doc.Intro != "" {
		intro = fmt.Sprintf(`<div class="intro" itemprop="intro">%s</div>`, block(p.Doc.Doc.Intro))
	}
	var es []string
	for _, e := range p.Doc.Entries {
		after := func(here string, ra *ResolvedAnchor) string {
			return alreadyHereHTML(here, ra) + touchedHTML(s, here, ra)
		}
		es = append(es, entryAnchorsHTML(here, &p.Doc, e, after)+extras(e.Slug))
	}
	return layout(s, here, title, fmt.Sprintf(`
<nav><a href="%s">%s at %s</a></nav>
<article class="draft" itemscope>
<p class="draft-label">Draft. Nothing here is testimony yet.</p>
<h1 itemprop="title">%s</h1>
<dl class="facts">
<dt>Base</dt><dd>%s</dd>
%s
%s
</dl>
%s
%s
%s
%s
</article>`, Rel(here, ""), esc(s.RepoName), esc(s.Generated.Short), inline(h1), baseHTML(p), revisitsHTML(here, p), notesFact, strings.Join(top, "\n"), intro, extras("intro"), strings.Join(es, "\n")), header)
}

// notesAnnotate: notes say which version of the draft they annotate. When it
// isn't this one, their quotes may have come loose.
func notesAnnotate(d *Draft) string {
	if d.Notes == nil || d.Notes.Annotates == "" {
		return ""
	}
	if d.Notes.Current {
		return ", annotating this version"
	}
	a := d.Notes.Annotates
	return fmt.Sprintf(`, annotating <data itemprop="annotates" value="%s">%s</data> <span class="note">an earlier version of the draft; quotes may have come loose</span>`, a, a)
}

func promptHTML(p *Prompt) string {
	options := ""
	if len(p.Options) > 0 {
		var lis []string
		for _, o := range p.Options {
			lis = append(lis, fmt.Sprintf(`<li itemprop="option">%s</li>`, inline(o)))
		}
		options = "<ul>" + strings.Join(lis, "") + "</ul>"
	}
	fallback := `<p class="fallback note">No fallback given, so silence doesn’t say what happens.</p>`
	if p.Fallback != "" {
		fallback = fmt.Sprintf(`<p class="fallback"><strong>If unanswered:</strong> <span itemprop="fallback">%s</span></p>`, inline(p.Fallback))
	}
	answer := `<p class="note">Not answered yet.</p>`
	if p.Answer != nil {
		answer = fmt.Sprintf(`<div class="answer" itemprop="answer">%s</div>`, block(p.Answer.Comment))
	}
	body := ""
	if p.Body != "" {
		body = block(p.Body)
	}
	return fmt.Sprintf(`<div class="prompt" itemprop="prompt" itemscope>
<p class="prompt-heading"><span class="kind" itemprop="kind">%s</span>: <span itemprop="text">%s</span></p>
%s%s
%s
%s
</div>`, esc(p.Kind), inline(p.Text), body, options, fallback, answer)
}

func AnnotationHTML(a Annotation) string {
	missing, quote, comment := "", "", ""
	if a.HasQuote && !a.Found {
		missing = `<p class="note">quote not found: it moved under the note</p>`
	}
	if a.HasQuote {
		quote = fmt.Sprintf(`<blockquote itemprop="quote">%s</blockquote>`, esc(a.Quote))
	}
	if a.Comment != "" {
		comment = fmt.Sprintf(`<div itemprop="comment">%s</div>`, block(a.Comment))
	}
	return fmt.Sprintf(`<aside class="annotation" itemprop="annotation" itemscope>
<p class="meta" itemprop="heading">%s</p>
%s%s
%s
</aside>`, esc(a.Heading), quote, missing, comment)
}

// --- parts ---

func entryHTML(here string, d *Doc, e *ResolvedEntry) string {
	return entryAnchorsHTML(here, d, e, nil)
}

// entryAnchorsHTML is an entry with something after each anchor, for the
// draft page (poplin). The reason comes first, then the verdict, the
// anchors, and what anchors at the entry, as in the workshop (georgine).
func entryAnchorsHTML(here string, d *Doc, e *ResolvedEntry, after func(string, *ResolvedAnchor) string) string {
	heading := fmt.Sprintf(`<span itemprop="title">%s</span>`, inline(e.Title))
	if e.Kind != "" {
		heading = fmt.Sprintf(`<span class="kind kind-%s" itemprop="kind">%s</span>: <span itemprop="title">%s</span>`, strings.ToLower(e.Kind), esc(e.Kind), inline(e.Title))
	}
	var anchors []string
	for _, a := range e.Resolved {
		h := anchorHTML(here, d, a)
		if after != nil {
			h = strings.TrimSuffix(h, "\n</div>") + after(here, a) + "\n</div>"
		}
		anchors = append(anchors, h)
	}
	if len(e.Cites) > 0 {
		anchors = append(anchors, citesHTML(e.Cites))
	}
	reason := ""
	if e.Body != "" {
		reason = fmt.Sprintf(`<div class="reason" itemprop="reason">%s</div>`, withSource(block(e.Body)))
	}
	return fmt.Sprintf(`<section class="entry" id="%s" itemprop="entry" itemscope>
<h2><a class="self" href="#%s">%s</a></h2>
%s
%s
%s
%s
</section>`, e.Slug, e.Slug, heading, reason, pairHTML(here, e), strings.Join(anchors, "\n"), anchoredByHTML(here, e))
}

var sourceLeadRE = regexp.MustCompile(`^<p><strong>(Because|Answer) \((.*?)\):</strong>`)

// withSource: the source stays as written, inside the bold lead where the
// reader sees it; the span only makes it findable.
func withSource(h string) string {
	return sourceLeadRE.ReplaceAllString(h, `<p><strong>$1 (<span itemprop="source">$2</span>):</strong>`)
}

func pairHTML(here string, e *ResolvedEntry) string {
	link := func(r, prop string, to EntryRef, text string) string {
		return fmt.Sprintf(`<a rel="%s" itemprop="%s" href="%s#%s">%s</a>`, r, prop, Rel(here, to.Doc.Href), to.Entry.Slug, text)
	}
	if e.Kind == "Answered" {
		v := verdictHTML(e)
		if e.Answers != nil {
			return fmt.Sprintf(`<p class="pair">Answers %s: %s.</p>`, link("answers", "answers", *e.Answers, "the plan’s guess"), v)
		}
		return fmt.Sprintf(`<p class="pair">%s. <span class="note">No guess in the plan has this title.</span></p>`, v)
	}
	if len(e.AnsweredBy) > 0 {
		var parts []string
		for _, a := range e.AnsweredBy {
			// An answer from a later plan that restated this guess names that
			// plan (lisle).
			text := "the as-built"
			if a.Entry.Answers == nil || a.Entry.Answers.Entry != e {
				text = a.Plan.Name + "’s as-built"
			}
			parts = append(parts, fmt.Sprintf("%s: %s", link("answered-by", "answeredBy", a, text), verdictHTML(a.Entry)))
		}
		return fmt.Sprintf(`<p class="pair">Answered in %s.</p>`, strings.Join(parts, ", "))
	}
	return ""
}

// verdictHTML is grommet's opening word, or a plain statement that there
// isn't one. The qualifiers after it stay in the prose.
func verdictHTML(a *ResolvedEntry) string {
	if a.Verdict == "" {
		return `<span class="note">no verdict (it doesn’t open with held, disproved, partly disproved, or not tested)</span>`
	}
	return fmt.Sprintf(`<strong class="verdict verdict-%s" itemprop="verdict">%s</strong>`, strings.Replace(a.Verdict, " ", "-", 1), a.Verdict)
}

func anchoredByHTML(here string, e *ResolvedEntry) string {
	if len(e.AnchoredBy) == 0 {
		return ""
	}
	var items []string
	for _, r := range e.AnchoredBy {
		items = append(items, fmt.Sprintf(`<a rel="anchored-by" itemprop="anchoredBy" href="%s#%s">%s, %s</a>`, Rel(here, r.Doc.Href), r.Entry.Slug, docName(r), kindTitle(r.Entry)))
	}
	return fmt.Sprintf(`<p class="pair">Anchored by %s.</p>`, strings.Join(items, "; "))
}

func revisitsHTML(here string, p *Plan) string {
	text, has := p.Doc.Doc.FM("revisits")
	var out []string
	if p.Revisits != nil {
		out = append(out, fmt.Sprintf(`<dt>Revisits</dt><dd><a rel="revisits" itemprop="revisits" href="%s">%s</a> <span class="meta">%s</span></dd>`, Rel(here, p.Revisits.Href), inline(p.Revisits.Doc.Doc.Title), esc(p.Revisits.Name)))
	} else if has {
		out = append(out, fmt.Sprintf(`<dt>Revisits</dt><dd><code itemprop="revisits">%s</code> <span class="note">not a plan on this site</span></dd>`, esc(text)))
	}
	if len(p.RevisitedBy) > 0 {
		var links []string
		for _, q := range p.RevisitedBy {
			links = append(links, fmt.Sprintf(`<a rel="revisited-by" itemprop="revisitedBy" href="%s">%s</a> <span class="meta">%s</span>`, Rel(here, q.Href), inline(q.Doc.Doc.Title), esc(q.Name)))
		}
		out = append(out, fmt.Sprintf(`<dt>Revisited by</dt><dd>%s</dd>`, strings.Join(links, "<br>")))
	}
	// A name two plans share (kersey): plain links, since it's an accident,
	// not a relation the profile defines.
	if len(p.SharesName) > 0 {
		var links []string
		for _, q := range p.SharesName {
			links = append(links, fmt.Sprintf(`<a href="%s">%s</a> <span class="meta">%s</span>`, Rel(here, q.Href), inline(q.Doc.Doc.Title), esc(q.File)))
		}
		out = append(out, fmt.Sprintf(`<dt>Shares its name with</dt><dd>%s</dd>`, strings.Join(links, "<br>")))
	}
	return strings.Join(out, "\n")
}

func docName(r EntryRef) string {
	if r.Doc == &r.Plan.Doc {
		return esc(r.Plan.Name)
	}
	return esc(r.Plan.Name + "'s as-built")
}

func kindTitle(e *ResolvedEntry) string {
	if e.Kind != "" {
		return fmt.Sprintf("%s: %s", esc(e.Kind), inline(e.Title))
	}
	return inline(e.Title)
}

// alreadyHereHTML lists the landed entries at a draft anchor's place, in the
// order shelf/draft-places.md gave (poplin): an open guess first, since this
// work might be its test, then declines, then decisions, then the rest. Newest
// first within each.
func alreadyHereHTML(here string, ra *ResolvedAnchor) string {
	refs := AlreadyHere(ra)
	if len(refs) == 0 {
		return ""
	}
	var items []string
	for _, r := range refs {
		// An open guess carries a second name, for readers that want only those (baize).
		prop := "alreadyHere"
		if OpenGuess(r.Entry) {
			prop = "alreadyHere openGuessHere"
		}
		items = append(items, fmt.Sprintf(`<a rel="already-here" itemprop="%s" href="%s#%s">%s</a> <span class="meta">in %s</span>`, prop, Rel(here, r.Doc.Href), r.Entry.Slug, kindTitle(r.Entry), docName(EntryRef{Plan: r.Plan, Doc: r.Doc, Entry: r.Entry})))
	}
	return fmt.Sprintf("\n<p class=\"pair\">Already here: %s.</p>", strings.Join(items, "; "))
}

// touchedHTML names the snapshots a draft anchor reaches (cheviot): the
// mechanical half of "look at how this affects that view".
func touchedHTML(s *Site, here string, ra *ResolvedAnchor) string {
	var items []string
	for _, t := range SnapshotsTouched(s, ra) {
		view := "no view"
		if t.Snapshot.View != "" {
			view = inline(firstSentence(t.Snapshot.View))
		}
		items = append(items, fmt.Sprintf(`<a itemprop="touchesSnapshot" href="%s">%s</a> <span class="meta">(%s)</span>, whose view is: %s`, Rel(here, t.Snapshot.Href), inline(t.Snapshot.Title), inline(t.Why()), view))
	}
	if len(items) == 0 {
		return ""
	}
	return fmt.Sprintf("\n<p class=\"pair\">A snapshot rests on this: %s</p>", strings.Join(items, "; "))
}

func anchorHTML(here string, d *Doc, ra *ResolvedAnchor) string {
	a := ra.Anchor
	label := "where"
	if a.IsNew {
		label = "where (new)"
	}
	place, target, quote, note, views, isNew := "", "", "", "", "", ""
	if ra.Place != nil {
		place = fmt.Sprintf(` <a rel="anchored-at" itemprop="place" href="%s">%s page</a>`, Rel(here, ra.Place.Href), ra.Place.Kind)
	}
	if ra.Entry != nil {
		target = fmt.Sprintf(`<p class="target"><span class="label">entry</span> <a rel="anchored-at" itemprop="target" href="%s#%s">%s</a> <span class="meta">in %s</span></p>`, Rel(here, ra.Entry.Doc.Href), ra.Entry.Entry.Slug, kindTitle(ra.Entry.Entry), docName(*ra.Entry))
	} else if ra.Plan != nil {
		target = fmt.Sprintf(`<p class="target"><span class="label">plan</span> <a rel="anchored-at" itemprop="target" href="%s">%s</a> <span class="meta">%s</span></p>`, Rel(here, ra.Plan.Href), inline(ra.Plan.Doc.Doc.Title), esc(ra.Plan.Name))
	}
	if a.HasQuote {
		quote = fmt.Sprintf(`<p class="quote"><span class="label">quote</span> <code itemprop="quote">%s</code></p>`, esc(a.Quote))
	}
	if ra.Note != "" {
		note = fmt.Sprintf(`<p class="note" itemprop="note">%s</p>`, esc(ra.Note))
	}
	if len(ra.Views) > 0 {
		var vs []string
		for _, v := range ra.Views {
			vs = append(vs, viewHTML(v))
		}
		views = `<div class="views">` + strings.Join(vs, "\n") + `</div>`
	}
	if a.IsNew {
		isNew = `<meta itemprop="new" content="true">`
	}
	return fmt.Sprintf(`<div class="anchor" itemprop="anchor" itemscope>
%s
<p class="where"><span class="label">%s</span> <code itemprop="where">%s</code>%s</p>
%s%s%s%s
</div>`, isNew, label, esc(a.Where), place, target, quote, note, views)
}

func viewHTML(v *View) string {
	rng, file, sameAs := "", "", ""
	if v.StartLine != 0 {
		rng = fmt.Sprintf(`<meta itemprop="startLine" content="%d"><meta itemprop="endLine" content="%d">`, v.StartLine, v.EndLine)
	}
	if v.File != "" {
		file = fmt.Sprintf(`<code class="file" itemprop="file">%s</code>`, esc(v.File))
	}
	if v.SameAs != "" {
		sameAs = fmt.Sprintf(`<meta itemprop="sameAs" content="%s">`, v.SameAs)
	}
	var matches, code []string
	for _, m := range v.At {
		matches = append(matches, matchHTML(m))
	}
	for _, h := range v.Hunks {
		code = append(code, hunkHTML(h))
	}
	return fmt.Sprintf(`<figure class="view status-%s" itemprop="view" itemscope>
<figcaption>
<span class="role" itemprop="role">%s</span>
<data itemprop="commit" value="%s"><code>%s</code></data>
<span class="status" itemprop="status">%s</span>
%s
<meta itemprop="matches" content="%d">%s%s%s
<span class="note" itemprop="note">%s</span>
</figcaption>
%s%s
</figure>`, v.Status, esc(v.Role), v.SHA, esc(v.Short), v.Status, file, v.Matches, strings.Join(matches, ""), rng, sameAs, inline(v.Note), strings.Join(code, "\n"), traceHTML(v))
}

// traceHTML: where a gone quote's lines went (jersey), its own item inside
// the view, so its code isn't read as the view's.
func traceHTML(v *View) string {
	t := v.Trace
	if t == nil {
		return ""
	}
	marked, removed, code, from := "", "", "", ""
	if t.Marked > 0 {
		marked = fmt.Sprintf(`<meta itemprop="markedLine" content="%d">`, t.Marked)
	}
	if t.Removed != "" {
		removed = fmt.Sprintf(`<meta itemprop="removedIn" content="%s">`, esc(t.Removed))
	}
	if t.Hunk != nil {
		code = "\n" + hunkHTML(*t.Hunk)
	}
	if v.TracedFrom != nil {
		from = fmt.Sprintf(`<meta itemprop="from" content="%s">`, v.TracedFrom.SHA)
	}
	words := ""
	if v.TracedFrom != nil {
		words = t.Words(*v.TracedFrom)
	}
	return fmt.Sprintf(`
<div class="trace" itemprop="trace" itemscope>
<p class="meta">%s<meta itemprop="how" content="%s"><meta itemprop="file" content="%s"><meta itemprop="startLine" content="%d"><meta itemprop="endLine" content="%d">%s%sTraced through git’s diffs: <span itemprop="note">%s</span></p>%s
</div>`, from, esc(t.How), esc(t.File), t.From, t.To, marked, removed, inline(words), code)
}

// matchHTML: one item per match, so a reader finds the quote's lines without
// the note.
func matchHTML(lines []int) string {
	return fmt.Sprintf(`<span itemprop="match" itemscope hidden><meta itemprop="startLine" content="%d"><meta itemprop="endLine" content="%d"></span>`, lines[0], lines[len(lines)-1])
}

// hunkHTML: codeStart comes just before the code it numbers; microdata keeps
// document order, so the nth codeStart belongs to the nth code. The numbers
// are a CSS counter from it, so code's text is just the code.
func hunkHTML(h Hunk) string {
	marked := map[int]bool{}
	for _, n := range h.Marked {
		marked[n] = true
	}
	lines := make([]string, len(h.Lines))
	for i, line := range h.Lines {
		if marked[h.Start+i] {
			lines[i] = fmt.Sprintf(`<mark class="line">%s</mark>`, esc(line))
		} else {
			lines[i] = fmt.Sprintf(`<span class="line">%s</span>`, esc(line))
		}
	}
	return fmt.Sprintf(`<meta itemprop="codeStart" content="%d"><pre itemprop="code" data-start="%d"><code style="counter-reset: line %d">%s</code></pre>`, h.Start, h.Start, h.Start-1, strings.Join(lines, "\n"))
}

// Every page's header says, in words, that a markdown copy has lost the rels
// and microdata (ikat): a converting fetch tool keeps only the text.
func layout(s *Site, here, title, main, header string) Page {
	// The home page's title already is the provenance, so it isn't said twice.
	provenance := fmt.Sprintf("%s at %s", s.RepoName, s.Generated.Short)
	if header == "" {
		header = fmt.Sprintf(`Generated from <span itemprop="repository">%s</span>
at <data itemprop="commit" value="%s"><code>%s</code></data>
<span class="meta">%s</span>`, esc(s.RepoName), s.Generated.SHA, esc(s.Generated.Short), s.Generated.SHA)
	}
	// The repository first, so a narrow browser tab still says which it is,
	// and the commit last (tarpaulin).
	pageTitle := provenance
	if here != "" {
		pageTitle = s.RepoName + " · " + strings.ReplaceAll(title, "`", "") + " · " + s.Generated.Short
	}
	return Page{Href: here, Title: title, HTML: fmt.Sprintf(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title>
<link rel="profile" href="%s">
<link rel="help" href="%s">
<link rel="stylesheet" href="%s">
</head>
<body>
<header class="provenance" itemscope>
%s
<span class="links"><a class="home-link" href="%s">home</a>
<a rel="help" href="%s">guide</a>
<a rel="about" class="about-link" href="%s">about</a>
<a class="profile-link" href="%s">profile</a>
<a rel="views" class="views-link" href="%s">views</a>%s%s</span>
<p class="fetch-the-html">Reading this as markdown? Converting it dropped the link relations and microdata that are this page's data. Fetch the HTML itself, with <code>curl</code>; the <a href="%s">profile</a> says what they mean.</p>
</header>
<main>
%s
</main>
</body>
</html>
`, esc(pageTitle), Rel(here, "profile/"), Rel(here, "guide/"), Rel(here, "style.css"), header, Rel(here, ""), Rel(here, "guide/"), Rel(here, "about/"), Rel(here, "profile/"), Rel(here, "snapshots/"), guidesLink(s, here), repoLink(s), Rel(here, "profile/"), main)}
}

// guidesLink is the header's link to docs/, when the repository has docs of
// its own (pongee, kasuri); otherwise guide/ already links all docs/ would hold.
func guidesLink(s *Site, here string) string {
	if len(s.Guides) == 0 {
		return ""
	}
	return fmt.Sprintf("\n<a class=\"guides-link\" href=\"%s\">docs</a>", Rel(here, DocDir+"/"))
}

// repoLink is the header's link to the code (chenille), when origin gives one.
func repoLink(s *Site) string {
	if s.RepoURL == "" {
		return ""
	}
	return fmt.Sprintf("\n<a rel=\"repository\" href=\"%s\">repository</a>", esc(s.RepoURL))
}

// whenHTML is the filename's date, and the commit that added the plan, which
// is what orders plans that share a date.
func whenHTML(p *Plan) string {
	date := "no date"
	if p.Date != "" {
		date = fmt.Sprintf(`<time itemprop="date" datetime="%s">%s</time>`, p.Date, p.Date)
	}
	if p.Added == nil {
		return date
	}
	at := time.Unix(p.Added.Time, 0).UTC().Format("2006-01-02T15:04:05.000Z")
	return fmt.Sprintf(`%s, added in <data itemprop="added" value="%s"><code>%s</code></data> <time datetime="%s">%s UTC</time>`, date, p.Added.SHA, esc(p.Added.Short), at, at[11:16])
}

func baseHTML(p *Plan) string {
	if p.Before != nil {
		return fmt.Sprintf(`<data itemprop="base" value="%s"><code>%s</code></data>`, p.Before.SHA, esc(p.Before.Short))
	}
	text := p.BeforeText
	if text == "" {
		text = "not given"
	}
	return fmt.Sprintf(`<span itemprop="base">%s</span>`, esc(text))
}

func frontmatterRest(d *PlanDoc, shown ...string) string {
	var out []string
outer:
	for _, kv := range d.Frontmatter {
		for _, s := range shown {
			if kv.Key == s {
				continue outer
			}
		}
		out = append(out, fmt.Sprintf(`<dt>%s</dt><dd>%s</dd>`, esc(strings.ToUpper(kv.Key[:1])+kv.Key[1:]), esc(kv.Value)))
	}
	return strings.Join(out, "\n")
}

// Rel is a relative href from one site directory to another, so the site
// works from any root, including file://.
func Rel(from, to string) string {
	depth := 0
	for _, part := range strings.Split(from, "/") {
		if part != "" {
			depth++
		}
	}
	p := strings.Repeat("../", depth) + encodeURI(to)
	if p == "" {
		return "./"
	}
	return p
}

// encodeURI is JavaScript's: it escapes everything but letters, digits and
// ;,/?:@&=+$-_.!~*'()#.
func encodeURI(s string) string {
	const keep = ";,/?:@&=+$-_.!~*'()#"
	var b strings.Builder
	for _, c := range []byte(s) {
		if (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || strings.IndexByte(keep, c) >= 0 {
			b.WriteByte(c)
		} else {
			fmt.Fprintf(&b, "%%%02X", c)
		}
	}
	return b.String()
}

var md = goldmark.New(
	goldmark.WithExtensions(extension.GFM),
	goldmark.WithRendererOptions(html.WithUnsafe()),
)

// inlineMD parses with only the paragraph block parser, so a title like
// "1. Install" stays text instead of becoming a list, as marked's parseInline
// leaves it.
var inlineMD = goldmark.New(
	goldmark.WithExtensions(extension.Strikethrough, extension.Linkify),
	goldmark.WithParserOptions(parser.WithBlockParsers(util.Prioritized(parser.NewParagraphParser(), 1000))),
	goldmark.WithRendererOptions(html.WithUnsafe()),
)

// docMD renders product read as a doc: its headings get ids, so "on this page"
// can link them (lisere).
var docMD = goldmark.New(
	goldmark.WithExtensions(extension.GFM),
	goldmark.WithParserOptions(parser.WithAutoHeadingID()),
	goldmark.WithRendererOptions(html.WithUnsafe()),
)

func docBlock(src string) string {
	var b bytes.Buffer
	docMD.Convert([]byte(src), &b)
	return b.String()
}

func block(src string) string {
	var b bytes.Buffer
	md.Convert([]byte(src), &b)
	return b.String()
}

func inline(src string) string {
	var b bytes.Buffer
	inlineMD.Convert([]byte(src), &b)
	out := strings.TrimSuffix(b.String(), "\n")
	out = strings.TrimPrefix(out, "<p>")
	return strings.TrimSuffix(out, "</p>")
}

func entryCount(n int) string {
	word := "entries"
	if n == 1 {
		word = "entry"
	}
	return fmt.Sprintf(`<data itemprop="entryCount" value="%d">%d %s</data>`, n, n, word)
}

func esc(s string) string {
	return strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;", `"`, "&quot;").Replace(s)
}
