package site

import (
	"fmt"
	"net/url"
	"path"
	"regexp"
	"sort"
	"strings"
	"unicode/utf8"
)

// Published (percaline): product promised to others. Anything under
// published/ is published: no kinds, no frontmatter. Its page is a guide's
// (what rests on it, what's touched it since, its history), with the views
// facing it and where to fetch it at the site's commit.

const PublishedDir = "published"

type Published struct {
	*RepoGuide
	Kind    string      // markdown, text, or other
	FacedBy []*Snapshot // views whose evidence cites it
	Copy    string      // the file's name beside its page, on the site
	Source  string      // the host's raw address at the site's commit, or ""
	Bytes   string
}

// ReadPublished reads everything under published/ at the site's commit.
func ReadPublished(s *Site) []*Published {
	cx := s.Context
	var out []*Published
	for _, f := range cx.Repo.Files(cx.Generated.SHA, PublishedDir) {
		if !strings.HasPrefix(f, PublishedDir+"/") {
			continue
		}
		text, _ := cx.Repo.Show(cx.Generated.SHA, f)
		rel := strings.TrimPrefix(f, PublishedDir+"/")
		p := &Published{RepoGuide: &RepoGuide{File: f, Name: rel}, Bytes: text}
		p.Href = PublishedDir + "/" + publishedSlug(rel) + "/"
		p.Copy = path.Base(f)
		p.Kind = kindOf(f, text)
		if p.Kind == "markdown" {
			p.Markdown = text
			p.Title, p.Opening = guideTitle(text)
		}
		if p.Title == "" {
			p.Title = rel
		}
		p.Source = rawURL(s.RepoURL, cx.Generated.SHA, f)
		guideHistory(s, p.RepoGuide)
		guideEntries(s, p.RepoGuide)
		p.FacedBy = facedBy(s, f)
		out = append(out, p)
	}
	sort.SliceStable(out, func(i, j int) bool { return localeLess(out[i].Title, out[j].Title) })
	return out
}

// publishedSlug keeps a published file's folders in its address, and its
// extension unless it's markdown, so a.md and a.json don't share a page.
func publishedSlug(rel string) string {
	rel = strings.TrimSuffix(rel, ".md")
	parts := strings.Split(rel, "/")
	for i, p := range parts {
		parts[i] = Slugify(p)
	}
	return strings.Join(parts, "/")
}

// rawURL is where a host serves a file's bytes at a commit, for the hosts
// phoropter can recognize from origin's web address: GitHub, and Gitea at
// codeberg.org. A self-hosted Gitea looks like any other host, so it gets
// none.
func rawURL(web, sha, file string) string {
	u, err := url.Parse(web)
	if err != nil || u.Host == "" {
		return ""
	}
	repoPath := strings.Trim(u.Path, "/")
	if strings.Count(repoPath, "/") != 1 {
		return ""
	}
	switch u.Host {
	case "github.com":
		return "https://raw.githubusercontent.com/" + repoPath + "/" + sha + "/" + file
	case "codeberg.org":
		return "https://codeberg.org/" + repoPath + "/raw/commit/" + sha + "/" + file
	}
	return ""
}

func PublishedListPage(s *Site) Page {
	here := PublishedDir + "/"
	var items []string
	for _, p := range s.Published {
		opening := ""
		if p.Opening != "" {
			opening = `: <span itemprop="opening">` + inline(firstSentence(p.Opening)) + `</span>`
		}
		items = append(items, fmt.Sprintf(`<li itemprop="published" itemscope><a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a> <span class="meta"><code itemprop="file">%s</code></span>%s</li>`, Rel(here, p.Href), inline(p.Title), esc(p.File), opening))
	}
	return listPage(s, here, "Published", "Product promised to others: anything under <code>published/</code>. Other repositories may copy it, so it’s kept readable and isn’t renamed at will. Each page shows what rests on it, the views facing it, and where to fetch it at this commit.", items, "Nothing is published here. Anything put under <code>published/</code> is published: product another repository may take on, with the reasons left here, one link away.")
}

func PublishedPage(s *Site, p *Published) Page {
	here := p.Href
	facts := fmt.Sprintf("\n<dt>On this site</dt><dd><a itemprop=\"copy\" href=\"%s\">%s</a></dd>", esc(p.Copy), esc(p.Copy))
	if p.Source != "" {
		facts += fmt.Sprintf("\n<dt>At this commit</dt><dd><a itemprop=\"source\" href=\"%s\">%s</a></dd>", esc(p.Source), esc(p.Source))
	} else {
		facts += "\n<dt>At this commit</dt><dd class=\"note\">no raw address: origin isn’t a host phoropter recognizes (GitHub, or Codeberg)</dd>"
	}
	sections := facingSection(here, p.FacedBy,
		"Each view whose evidence cites it: what the publisher thinks it promises, and how sure.",
		"No view cites it. A publisher keeps a view of what it promises, with this file as evidence.")
	body := productBody(p.Kind, p.Markdown, p.Bytes)
	return productPage(s, p.RepoGuide, productShape{
		up: PublishedDir + "/", upLabel: "published", itemprop: "publishedPage",
		restsOn: "Every entry anchored at it, oldest first: the reasons it doesn’t carry itself.",
		none:    "No entry is anchored here. The reasons for a published thing are plans anchored at it.",
		facts:   facts, sections: sections, body: body, bodyClass: "guide-text",
	})
}

// danglingLinks: a markdown link in a published file that leaves published/,
// which works on the site and dangles in someone else's copy (percaline).
var publishedLinkRE = regexp.MustCompile(`\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|(?m)^\s{0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)`)

func danglingLinks(file, text string) []string {
	var out []string
	for _, m := range publishedLinkRE.FindAllStringSubmatch(text, -1) {
		link := m[1]
		if link == "" {
			link = m[2]
		}
		if link == "" || strings.HasPrefix(link, "#") || strings.HasPrefix(link, "//") {
			continue
		}
		if u, err := url.Parse(link); err == nil && u.Scheme != "" {
			continue
		}
		target := link
		if i := strings.IndexAny(target, "#?"); i >= 0 {
			target = target[:i]
		}
		var resolved string
		if strings.HasPrefix(target, "/") {
			resolved = strings.TrimPrefix(path.Clean(target), "/")
		} else {
			resolved = path.Clean(path.Join(path.Dir(file), target))
		}
		if resolved != PublishedDir && !strings.HasPrefix(resolved, PublishedDir+"/") {
			out = append(out, link)
		}
	}
	return out
}

// kindOf: markdown is shown as a page, other text as text, the rest listed.
func kindOf(file, text string) string {
	switch {
	case strings.HasSuffix(file, ".md"):
		return "markdown"
	case utf8.ValidString(text) && !strings.ContainsRune(text, 0):
		return "text"
	}
	return "other"
}

// facedBy is every view whose evidence cites file.
func facedBy(s *Site, file string) []*Snapshot {
	var out []*Snapshot
	for _, sn := range s.Snapshots {
		for _, it := range sn.Items {
			if it.Anchor != nil && it.Anchor.Target.File == file {
				out = append(out, sn)
				break
			}
		}
	}
	return out
}

func facingSection(here string, views []*Snapshot, meta, none string) string {
	var faced []string
	for _, sn := range views {
		view := ""
		if sn.View != "" {
			view = `: <span itemprop="snapshotView">` + inline(firstSentence(sn.View)) + `</span>`
		}
		faced = append(faced, fmt.Sprintf(`<li><a itemprop="facedBy" href="%s">%s</a>%s</li>`, Rel(here, sn.Href), inline(sn.Title), view))
	}
	list := `<p class="note">` + none + `</p>`
	if len(faced) > 0 {
		list = `<ul class="list">` + strings.Join(faced, "\n") + `</ul>`
	}
	return "\n<section id=\"facing\"><h2>The views facing it</h2>\n<p class=\"meta\">" + meta + "</p>\n" + list + "\n</section>"
}

func productBody(kind, markdown, bytes string) string {
	switch kind {
	case "markdown":
		return docBlock(markdown)
	case "text":
		return "<pre><code>" + esc(bytes) + "</code></pre>"
	}
	return `<p class="note">Not text: fetch it from the links above.</p>`
}
