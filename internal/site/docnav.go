package site

// The docs' table of contents (lisere): docs/index.md, when there is one,
// puts the docs in order and in groups, by the order it links them and the ##
// headings they fall under. Docs it doesn't link come after, by title. The
// same order lists the docs everywhere, and every doc's page carries it as
// links: where it falls, the previous and next doc, and its own headings.

import (
	"fmt"
	"net/url"
	"path"
	"regexp"
	"strings"
)

// DocIndexFile is the front page that orders the docs.
const DocIndexFile = DocDir + "/index.md"

type NavGroup struct {
	Title string // the index's ## heading, or "" before the first, or for docs it doesn't link
	Items []*RepoGuide
}

// DocsNav is every doc in the index's order, grouped, then the rest.
type DocsNav struct {
	Groups []NavGroup
	Order  []*RepoGuide // flattened: previous and next walk this

	fromPhoropter bool // phoropter's own docs have been added (damassin)
}

func (n *DocsNav) indexOf(file string) int {
	if n == nil {
		return -1
	}
	for i, g := range n.Order {
		if g.File == file {
			return i
		}
	}
	return -1
}

// Has: whether a file is in the navigation.
func (n *DocsNav) Has(file string) bool { return n.indexOf(file) >= 0 }

// HasHref: whether a page is in the navigation, under any file.
func (n *DocsNav) HasHref(href string) bool {
	if n == nil {
		return false
	}
	for _, g := range n.Order {
		if g.Href == href {
			return true
		}
	}
	return false
}

var navLinkRE = regexp.MustCompile(`\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)`)

// ReadDocsNav orders the site's docs, and the published markdown the index links.
func ReadDocsNav(s *Site) *DocsNav {
	byFile := map[string]*RepoGuide{}
	for _, g := range s.Guides {
		byFile[g.File] = g
	}
	for _, p := range s.Published {
		if p.Kind == "markdown" {
			byFile[p.File] = p.RepoGuide
		}
	}
	nav := &DocsNav{}
	seen := map[string]bool{}
	add := func(title string, g *RepoGuide) {
		if seen[g.File] {
			return
		}
		seen[g.File] = true
		if len(nav.Groups) == 0 || nav.Groups[len(nav.Groups)-1].Title != title {
			nav.Groups = append(nav.Groups, NavGroup{Title: title})
		}
		last := &nav.Groups[len(nav.Groups)-1]
		last.Items = append(last.Items, g)
		nav.Order = append(nav.Order, g)
	}
	if index := byFile[DocIndexFile]; index != nil {
		add("", index)
		group := ""
		fenced := false
		for _, line := range strings.Split(index.Markdown, "\n") {
			if strings.HasPrefix(strings.TrimSpace(line), "```") {
				fenced = !fenced
			}
			if fenced {
				continue
			}
			if strings.HasPrefix(line, "## ") {
				group = strings.TrimSpace(strings.TrimPrefix(line, "## "))
				continue
			}
			for _, m := range navLinkRE.FindAllStringSubmatch(line, -1) {
				if file, ok := linkedFile(DocIndexFile, m[1]); ok {
					if g := byFile[file]; g != nil {
						add(group, g)
					}
				}
			}
		}
	}
	// Docs the index doesn't link, by title, as ReadGuides sorted them.
	rest := ""
	if len(nav.Order) > 0 {
		rest = "More"
	}
	for _, g := range s.Guides {
		add(rest, g)
	}
	return nav
}

// linkedFile is the repository file a relative link in from points at, with
// its fragment dropped; false for a URL, an absolute path, or one that climbs out.
func linkedFile(from, link string) (string, bool) {
	if link == "" || strings.HasPrefix(link, "#") || strings.HasPrefix(link, "/") {
		return "", false
	}
	if u, err := url.Parse(link); err != nil || u.Scheme != "" || u.Host != "" {
		return "", false
	}
	if i := strings.IndexAny(link, "#?"); i >= 0 {
		link = link[:i]
	}
	if unescaped, err := url.PathUnescape(link); err == nil {
		link = unescaped
	}
	file := path.Clean(path.Join(path.Dir(from), link))
	if file == "." || strings.HasPrefix(file, "../") || file == ".." {
		return "", false
	}
	return file, true
}

// DocsInOrder: the docs and the published markdown the index links, in the
// navigation's order. Published things the index doesn't link aren't here.
func DocsInOrder(s *Site) []*RepoGuide {
	if s.DocsNav == nil {
		return s.Guides
	}
	return s.DocsNav.Order
}

// pageOfFile is the record's page for a file in the repository: a doc's, a
// published thing's, or the file page plans give it.
func pageOfFile(s *Site, file string) (string, bool) {
	for _, g := range s.Guides {
		if g.File == file {
			return g.Href, true
		}
	}
	for _, p := range s.Published {
		if p.File == file {
			return p.Href, true
		}
	}
	for _, p := range s.Places {
		if p.Kind == "file" && p.Full == file {
			return p.Href, true
		}
	}
	return "", false
}

var hrefRE = regexp.MustCompile(`href="([^"]*)"`)

// docLinks sends a doc's relative links to repository files to their pages
// on the record (lisere), so a link that works on GitHub works on the site.
func docLinks(s *Site, here, file, html string) string {
	return hrefRE.ReplaceAllStringFunc(html, func(m string) string {
		link := hrefRE.FindStringSubmatch(m)[1]
		target, ok := linkedFile(file, strings.ReplaceAll(link, "&amp;", "&"))
		if !ok {
			return m
		}
		page, ok := pageOfFile(s, target)
		if !ok {
			return m
		}
		frag := ""
		if i := strings.Index(link, "#"); i >= 0 {
			frag = link[i:]
		}
		return fmt.Sprintf(`href="%s%s"`, Rel(here, page), frag)
	})
}

var docHeadingRE = regexp.MustCompile(`<h([23]) id="([^"]+)">(.*?)</h[23]>`)

// onThisPageHTML is a doc's own ## and ### headings, linked (lisere).
func onThisPageHTML(body string) string {
	var items []string
	for _, m := range docHeadingRE.FindAllStringSubmatch(body, -1) {
		items = append(items, fmt.Sprintf(`<li class="level-%s"><a itemprop="heading" href="#%s">%s</a></li>`, m[1], m[2], stripTags(m[3])))
	}
	if len(items) == 0 {
		return ""
	}
	return fmt.Sprintf(`
<nav id="on-this-page" itemprop="onThisPage" itemscope><h2>On this page</h2>
<ul class="list">%s</ul>
</nav>`, strings.Join(items, "\n"))
}

var tagRE = regexp.MustCompile(`<[^>]+>`)

func stripTags(h string) string { return tagRE.ReplaceAllString(h, "") }

// docsNavHTML: where this doc falls among the docs, and the doc before and
// after it, as links (lisere). Empty when the page isn't in the navigation.
func docsNavHTML(s *Site, here, file string) (pager, nav string) {
	n := s.DocsNav
	i := n.indexOf(file)
	if i < 0 {
		return "", ""
	}
	var ways []string
	if i > 0 {
		p := n.Order[i-1]
		ways = append(ways, fmt.Sprintf(`<a rel="prev" itemprop="prev" href="%s">← %s</a>`, Rel(here, p.Href), inline(p.Title)))
	}
	if i+1 < len(n.Order) {
		p := n.Order[i+1]
		ways = append(ways, fmt.Sprintf(`<a rel="next" itemprop="next" href="%s">%s →</a>`, Rel(here, p.Href), inline(p.Title)))
	}
	if len(ways) > 0 {
		pager = "\n<nav class=\"pager\">" + strings.Join(ways, "\n") + "</nav>"
	}
	var groups []string
	for _, g := range n.Groups {
		var items []string
		for _, d := range g.Items {
			current := ""
			if d.File == file {
				current = ` aria-current="page"`
			}
			items = append(items, fmt.Sprintf(`<li itemprop="navItem" itemscope><a itemprop="url" href="%s"%s><span itemprop="title">%s</span></a></li>`, Rel(here, d.Href), current, inline(d.Title)))
		}
		title := ""
		if g.Title != "" {
			title = fmt.Sprintf(`<h3 itemprop="title">%s</h3>`, inline(g.Title))
		}
		groups = append(groups, fmt.Sprintf(`<section itemprop="navGroup" itemscope>%s<ul class="list">%s</ul></section>`, title, strings.Join(items, "\n")))
	}
	nav = fmt.Sprintf(`
<nav id="docs-nav" itemprop="docsNav" itemscope><h2>In these docs</h2>
%s
</nav>`, strings.Join(groups, "\n"))
	return pager, nav
}

// ReaderPage is an address of the docs' reader (aerophane), under s/, and the record page it draws.
// They're the same path, but for the reader's home, which draws the index or the docs' list.
type ReaderPage struct{ Path, Record, Title string }

// ReaderPages: every page the reader on a built site draws, home first. Home is the index when there
// is one, else the docs' list; then each doc in the nav's order, then phoropter's guide and "What
// phoropter is", which every site serves.
func ReaderPages(s *Site) []ReaderPage {
	home := ReaderPage{Record: DocDir + "/", Title: "Docs"}
	docs := s.Guides
	if s.DocsNav != nil {
		docs = s.DocsNav.Order
	}
	var pages []ReaderPage
	seen := map[string]bool{}
	for _, g := range docs {
		if g.File == DocIndexFile {
			home = ReaderPage{Record: g.Href, Title: g.Title}
		}
		if !seen[g.Href] {
			seen[g.Href] = true
			pages = append(pages, ReaderPage{Path: g.Href, Record: g.Href, Title: g.Title})
		}
	}
	for _, p := range []ReaderPage{{DocDir + "/", DocDir + "/", "Docs"}, {"guide/", "guide/", "Working with plans"}, {"about/", "about/", "What phoropter is"}} {
		if !seen[p.Path] {
			seen[p.Path] = true
			pages = append(pages, p)
		}
	}
	return append([]ReaderPage{home}, pages...)
}
