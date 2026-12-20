package site

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"golang.org/x/net/html"
)

// Adopted (holland): copies of other repositories' published things, in
// adopted/, under a name we choose. Where each came from is one line in
// adopted/sources.md: the publisher's page, and its bytes at a commit.

const AdoptedDir = "adopted"
const SourcesFile = AdoptedDir + "/sources.md"

type Adopted struct {
	*RepoGuide
	Kind    string
	Bytes   string
	From    string // the publisher's page, or ""
	Source  string // the bytes at the commit they were taken from, or "" with no line
	Commit  string // the commit in Source, when it names one
	FacedBy []*Snapshot
}

// A SourceLine is one copy's line in adopted/sources.md.
type SourceLine struct {
	Name, From, At string
}

var sourceLineRE = regexp.MustCompile("^- `([^`]+)`:(?: from (\\S+),)? at (\\S+)\\s*$")
var commitInURLRE = regexp.MustCompile(`(?:^|/)([0-9a-f]{40})(?:/|$)`)

const sourcesHeader = "# Where each copy came from\n\nWritten by `phoropter adopt`: one line per copy in `adopted/`, with the publisher's page (where its reasons are) and the address of its bytes at the commit it was taken from. The commit is the version.\n\n"

func ParseSources(text string) []SourceLine {
	var out []SourceLine
	for _, line := range strings.Split(text, "\n") {
		if m := sourceLineRE.FindStringSubmatch(strings.TrimSpace(line)); m != nil {
			out = append(out, SourceLine{Name: m[1], From: m[2], At: m[3]})
		}
	}
	return out
}

func FormatSources(lines []SourceLine) string {
	sort.SliceStable(lines, func(i, j int) bool { return lines[i].Name < lines[j].Name })
	var b strings.Builder
	b.WriteString(sourcesHeader)
	for _, l := range lines {
		if l.From != "" {
			fmt.Fprintf(&b, "- `%s`: from %s, at %s\n", l.Name, l.From, l.At)
		} else {
			fmt.Fprintf(&b, "- `%s`: at %s\n", l.Name, l.At)
		}
	}
	return b.String()
}

// CommitIn is the full commit an address names, or "".
func CommitIn(addr string) string {
	if m := commitInURLRE.FindStringSubmatch(addr); m != nil {
		return m[1]
	}
	return ""
}

// ReadAdopted reads every copy in adopted/ at the site's commit.
func ReadAdopted(s *Site) []*Adopted {
	cx := s.Context
	sources := map[string]SourceLine{}
	if text, ok := cx.Repo.Show(cx.Generated.SHA, SourcesFile); ok {
		for _, l := range ParseSources(text) {
			sources[l.Name] = l
		}
	}
	var out []*Adopted
	for _, f := range cx.Repo.Files(cx.Generated.SHA, AdoptedDir) {
		if !strings.HasPrefix(f, AdoptedDir+"/") || f == SourcesFile {
			continue
		}
		text, _ := cx.Repo.Show(cx.Generated.SHA, f)
		name := strings.TrimPrefix(f, AdoptedDir+"/")
		a := &Adopted{RepoGuide: &RepoGuide{File: f, Name: name}, Bytes: text}
		a.Href = AdoptedDir + "/" + publishedSlug(name) + "/"
		a.Kind = kindOf(f, text)
		if a.Kind == "markdown" {
			a.Markdown = text
			a.Title, a.Opening = guideTitle(text)
		}
		if a.Title == "" {
			a.Title = name
		}
		if l, ok := sources[name]; ok {
			a.From, a.Source, a.Commit = l.From, l.At, CommitIn(l.At)
		}
		guideHistory(s, a.RepoGuide)
		guideEntries(s, a.RepoGuide)
		a.FacedBy = facedBy(s, f)
		out = append(out, a)
	}
	sort.SliceStable(out, func(i, j int) bool { return localeLess(out[i].Title, out[j].Title) })
	return out
}

func AdoptedListPage(s *Site) Page {
	here := AdoptedDir + "/"
	var items []string
	for _, a := range s.Adopted {
		facts := ""
		if a.From != "" {
			facts += fmt.Sprintf(` from <a itemprop="from" href="%s">%s</a>`, esc(a.From), esc(hostOf(a.From)))
		}
		if a.Commit != "" {
			facts += fmt.Sprintf(` at <data itemprop="commit" value="%s"><code>%s</code></data>`, a.Commit, a.Commit[:7])
		}
		if a.Source != "" {
			facts += fmt.Sprintf(` <a itemprop="source" href="%s">(its bytes)</a>`, esc(a.Source))
		} else {
			facts += ` <span class="note">(no line in adopted/sources.md says where it came from)</span>`
		}
		items = append(items, fmt.Sprintf(`<li itemprop="adopted" itemscope><a rel="item" itemprop="url" href="%s"><span itemprop="title">%s</span></a> <span class="meta"><code itemprop="file">%s</code>%s</span></li>`, Rel(here, a.Href), inline(a.Title), esc(a.File), facts))
	}
	return listPage(s, here, "Adopted", "Copies of what other repositories publish, in <code>adopted/</code>, each from its publisher at one commit (<code>adopted/sources.md</code>). Each page shows what of ours rests on it, Declines included, and the views we hold of it.", items, "Nothing is adopted here. <code>phoropter adopt &lt;a published page&gt;</code> copies one in, from a commit, and the plan that adopts it says why.")
}

func AdoptedPage(s *Site, a *Adopted) Page {
	here := a.Href
	var facts string
	if a.From != "" {
		facts += fmt.Sprintf("\n<dt>From</dt><dd><a itemprop=\"from\" href=\"%s\">%s</a></dd>", esc(a.From), esc(a.From))
	}
	if a.Source != "" {
		facts += fmt.Sprintf("\n<dt>Taken at</dt><dd><a itemprop=\"source\" href=\"%s\">%s</a></dd>", esc(a.Source), esc(a.Source))
	} else {
		facts += "\n<dt>Taken at</dt><dd class=\"note\">no line in <code>adopted/sources.md</code> says where it came from</dd>"
	}
	return productPage(s, a.RepoGuide, productShape{
		up: AdoptedDir + "/", upLabel: "adopted", itemprop: "adoptedPage",
		restsOn: "Every entry of ours anchored at it, oldest first: why we took it, what we rely on, and what we decline.",
		none:    "No entry of ours is anchored here. The plan that adopted it usually is.",
		facts:   facts,
		sections: facingSection(here, a.FacedBy,
			"Each view of ours whose evidence cites it: how we stand to it.",
			"No view of ours cites it: nobody here has said how we stand to it."),
		body: productBody(a.Kind, a.Markdown, a.Bytes),
	})
}

func hostOf(addr string) string {
	if u, err := url.Parse(addr); err == nil && u.Host != "" {
		return u.Host + u.Path
	}
	return addr
}

// --- fetching: only when someone runs phoropter adopt (bombazine) ---

var client = &http.Client{Timeout: 30 * time.Second}

func fetch(addr string) ([]byte, error) {
	resp, err := client.Get(addr)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("%s answered %s", addr, resp.Status)
	}
	return io.ReadAll(resp.Body)
}

// SourceOf reads a published thing's page and gives its bytes' address at
// the site's commit: the page's source property (percaline).
func SourceOf(page string) (string, error) {
	b, err := fetch(page)
	if err != nil {
		return "", err
	}
	root, err := html.Parse(bytes.NewReader(b))
	if err != nil {
		return "", err
	}
	base, _ := url.Parse(page)
	var src, kind string
	var walk func(n *html.Node)
	walk = func(n *html.Node) {
		if n.Type == html.ElementNode {
			for _, a := range n.Attr {
				if a.Key == "itemprop" && a.Val == "source" && src == "" {
					for _, h := range n.Attr {
						if h.Key == "href" {
							if u, err := base.Parse(h.Val); err == nil {
								src = u.String()
							}
						}
					}
				}
				if a.Key == "itemprop" && (a.Val == "publishedPage" || a.Val == "adoptedPage") && kind == "" {
					kind = a.Val
				}
			}
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	walk(root)
	switch {
	case kind != "publishedPage":
		return "", fmt.Errorf("%s isn't a published thing's page on a phoropter site (it has no publishedPage)", page)
	case src == "":
		return "", fmt.Errorf("%s has no raw address at a commit, because its host isn't one phoropter recognizes; adopt the file's address at a commit instead", page)
	}
	return src, nil
}

// Adopt copies a published thing into dir's adopted/ and records its line.
// addr is a published page, or the bytes' address at a commit. It returns
// the copy's path and its line.
func Adopt(dir, addr, name string) (string, SourceLine, error) {
	line := SourceLine{At: addr}
	if CommitIn(addr) == "" || strings.HasSuffix(addr, "/") {
		src, err := SourceOf(addr)
		if err != nil {
			return "", line, err
		}
		line = SourceLine{From: addr, At: src}
	}
	if CommitIn(line.At) == "" {
		return "", line, fmt.Errorf("%s doesn't name a commit, so it could change under us; adopt from an address at a commit", line.At)
	}
	b, err := fetch(line.At)
	if err != nil {
		return "", line, err
	}
	if name == "" {
		name = path.Base(line.At)
	}
	name = strings.TrimPrefix(filepath.ToSlash(name), AdoptedDir+"/")
	if name == "sources.md" || strings.Contains(name, "..") || strings.HasPrefix(name, "/") {
		return "", line, fmt.Errorf("%q can't be a copy's name in adopted/", name)
	}
	line.Name = name
	file := filepath.Join(dir, AdoptedDir, filepath.FromSlash(name))
	if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
		return "", line, err
	}
	if err := os.WriteFile(file, b, 0o644); err != nil {
		return "", line, err
	}
	sf := filepath.Join(dir, filepath.FromSlash(SourcesFile))
	old, _ := os.ReadFile(sf)
	var lines []SourceLine
	for _, l := range ParseSources(string(old)) {
		if l.Name != name {
			lines = append(lines, l)
		}
	}
	lines = append(lines, line)
	if err := os.WriteFile(sf, []byte(FormatSources(lines)), 0o644); err != nil {
		return "", line, err
	}
	return filepath.Join(AdoptedDir, filepath.FromSlash(name)), line, nil
}

// A Moved is what adopt --check found for one copy.
type Moved struct {
	Line SourceLine
	Said string
}

// CheckAdopted asks each copy's publisher whether it has moved on. It writes
// nothing, and what it finds is a finding.
func CheckAdopted(dir string) ([]Moved, error) {
	text, err := os.ReadFile(filepath.Join(dir, filepath.FromSlash(SourcesFile)))
	if err != nil {
		return nil, fmt.Errorf("there's no %s here: nothing has been adopted", SourcesFile)
	}
	var out []Moved
	for _, l := range ParseSources(string(text)) {
		m := Moved{Line: l}
		mine, err := os.ReadFile(filepath.Join(dir, AdoptedDir, filepath.FromSlash(l.Name)))
		switch {
		case err != nil:
			m.Said = "the copy isn't in adopted/"
		case l.From == "":
			m.Said = "no publisher's page recorded, so there's nobody to ask"
		default:
			src, err := SourceOf(l.From)
			if err != nil {
				m.Said = "couldn't ask: " + err.Error()
				break
			}
			now, err := fetch(src)
			if err != nil {
				m.Said = "couldn't fetch what it publishes now: " + err.Error()
				break
			}
			was, nowC := short7(CommitIn(l.At)), short7(CommitIn(src))
			switch {
			case bytes.Equal(now, mine) && was == nowC:
				m.Said = "same, at `" + was + "`"
			case bytes.Equal(now, mine):
				m.Said = fmt.Sprintf("same bytes, published again at `%s` (copy taken at `%s`)", nowC, was)
			default:
				m.Said = fmt.Sprintf("moved on, from `%s` to `%s`: %s", was, nowC, src)
			}
		}
		out = append(out, m)
	}
	return out, nil
}

func short7(sha string) string {
	if len(sha) > 7 {
		return sha[:7]
	}
	return sha
}
