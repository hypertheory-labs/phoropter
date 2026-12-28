package site

// Phoropter's docs on working this way (damassin): published in phoropter's
// repository and carried in the binary, like the guide and "What phoropter
// is", so every site serves them at phoropter/<name>/ and lists them after
// its own docs, "From phoropter", in the order phoropter's own docs/index.md
// links them. Where a repository already has an identical copy (phoropter's
// own published one, or one adopted), that copy stands and the group leaves
// it out.

import (
	"fmt"
	"sort"
	"strings"
)

// EmbeddedDoc is one of phoropter's docs, as the binary carries it.
type EmbeddedDoc struct {
	Name     string // its file's name in phoropter's published/, without .md
	Markdown string
}

// EmbeddedDocsInOrder orders the binary's docs by phoropter's docs/index.md:
// what it links under published/, in its order, then the rest by name.
func EmbeddedDocsInOrder(index string, files map[string]string) []EmbeddedDoc {
	var out []EmbeddedDoc
	seen := map[string]bool{}
	for _, m := range navLinkRE.FindAllStringSubmatch(index, -1) {
		file, ok := linkedFile(DocIndexFile, m[1])
		if !ok || !strings.HasPrefix(file, PublishedDir+"/") {
			continue
		}
		name := strings.TrimSuffix(strings.TrimPrefix(file, PublishedDir+"/"), ".md")
		if md, ok := files[name]; ok && !seen[name] {
			seen[name] = true
			out = append(out, EmbeddedDoc{Name: name, Markdown: md})
		}
	}
	var rest []string
	for name := range files {
		if !seen[name] {
			rest = append(rest, name)
		}
	}
	sort.Strings(rest)
	for _, name := range rest {
		out = append(out, EmbeddedDoc{Name: name, Markdown: files[name]})
	}
	return out
}

// embeddedHref is where a site serves one of phoropter's docs: the guide and
// "What phoropter is" where they've always been, the rest under phoropter/.
func embeddedHref(name string) string {
	switch name {
	case "guide":
		return "guide/"
	case "what-phoropter-is":
		return "about/"
	}
	return "phoropter/" + Slugify(name) + "/"
}

// fromPhoropterFile is the name an embedded doc goes by among a site's docs,
// one no file in a repository can have.
func fromPhoropterFile(name string) string { return "(phoropter)/" + name + ".md" }

// addFromPhoropter puts phoropter's docs in the navigation, after the
// repository's own, once.
func addFromPhoropter(s *Site, guide Guide) {
	if s.DocsNav == nil || s.DocsNav.fromPhoropter {
		return
	}
	s.DocsNav.fromPhoropter = true
	same := map[string]bool{}
	for _, p := range s.Published {
		same[p.Bytes] = true
	}
	for _, a := range s.Adopted {
		same[a.Bytes] = true
	}
	var group []*RepoGuide
	for _, d := range guide.Docs {
		if same[d.Markdown] {
			continue
		}
		g := &RepoGuide{File: fromPhoropterFile(d.Name), Name: d.Name, Href: embeddedHref(d.Name), Markdown: d.Markdown}
		g.Title, g.Opening = guideTitle(d.Markdown)
		if g.Title == "" {
			g.Title = d.Name
		}
		group = append(group, g)
	}
	if len(group) == 0 {
		return
	}
	s.DocsNav.Groups = append(s.DocsNav.Groups, NavGroup{Title: "From phoropter", Items: group})
	s.DocsNav.Order = append(s.DocsNav.Order, group...)
}

// embeddedLinks sends a link between phoropter's docs (`using-a-view.md`, as
// written in phoropter's published/) to where this site serves that doc.
func embeddedLinks(here, html string, docs []EmbeddedDoc) string {
	names := map[string]bool{}
	for _, d := range docs {
		names[d.Name] = true
	}
	return hrefRE.ReplaceAllStringFunc(html, func(m string) string {
		link := hrefRE.FindStringSubmatch(m)[1]
		file, ok := linkedFile(PublishedDir+"/x.md", link)
		if !ok || !strings.HasPrefix(file, PublishedDir+"/") || !strings.HasSuffix(file, ".md") {
			return m
		}
		name := strings.TrimSuffix(strings.TrimPrefix(file, PublishedDir+"/"), ".md")
		if !names[name] {
			return m
		}
		frag := ""
		if i := strings.Index(link, "#"); i >= 0 {
			frag = link[i:]
		}
		return fmt.Sprintf(`href="%s%s"`, Rel(here, embeddedHref(name)), frag)
	})
}

// fromPhoropterPage is one of phoropter's docs on a site: the doc, read the
// way a published one is, with where it falls among the docs.
func fromPhoropterPage(s *Site, guide Guide, d EmbeddedDoc) Page {
	here := embeddedHref(d.Name)
	body := h1RE.ReplaceAllString(docBlock(d.Markdown), "")
	body = embeddedLinks(here, body, guide.Docs)
	title, _ := guideTitle(d.Markdown)
	if title == "" {
		title = d.Name
	}
	// Where the repository has its own identical copy (phoropter's own published one), the doc
	// takes that copy's place among the docs.
	file := fromPhoropterFile(d.Name)
	if !s.DocsNav.Has(file) {
		for _, g := range s.DocsNav.Order {
			if g.Markdown == d.Markdown {
				file = g.File
				break
			}
		}
	}
	pager, nav := docsNavHTML(s, here, file)
	return layout(s, here, title, fmt.Sprintf(`
<nav><a rel="collection" href="%s">%s</a> › <a rel="up" href="%s">docs</a></nav>
<article itemscope itemprop="publishedPage">
<h1 itemprop="title">%s</h1>
<p class="meta">From phoropter, <span itemprop="fromPhoropter">%s</span>. It describes the tool, so it’s the same on every site this phoropter generates; phoropter publishes it, and a repository can adopt a copy.</p>%s
<div class="guide-text">
%s
</div>%s%s
</article>`, Rel(here, ""), esc(s.RepoName), Rel(here, DocDir+"/"), inline(title), esc(guide.Version), onThisPageHTML(body), body, pager, nav), "")
}
