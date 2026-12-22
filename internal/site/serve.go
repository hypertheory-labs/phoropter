package site

import (
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"syscall"
	"time"
)

// Serve builds the site, then serves it read-only. A commit's site never
// changes, but HEAD does: served at HEAD, a request after HEAD moves builds the
// new commit first and swaps it in whole (poplin). The other exceptions are in
// the repo's working tree, under drafts/: the draft, read on every request to
// draft/ (loden), and linked from every page's header while it exists; and
// notes on landed plans, shown on each plan's page and counted on the home
// page (tarlatan, organza).

type ServeOptions struct {
	Repo      *Repo
	Ref       string
	Out       string
	Port      int
	ExactPort bool // otherwise a taken port moves to the next free one (batik)
	Store     *Store
	Guide     Guide
	OnRebuild func(s *Site, pages int) // after a rebuild is swapped in
	// Front, when set, is what's served, given the record's own handler: the
	// workshop beside it at /s/ (serge). The record knows nothing of it.
	Front func(record http.Handler) http.Handler
}

type Served struct {
	Port   int
	URL    string
	Pages  int
	Site   *Site // as first built
	Server *http.Server
	live   *live
}

// Rebuild builds the site again now, at the ref it was served at.
func (s *Served) Rebuild() error {
	_, err := s.live.current(true)
	return err
}

// live is what changes while serving: the site and the directory it's in.
type live struct {
	mu      sync.Mutex
	o       ServeOptions
	site    *Site
	root    string
	checked time.Time
	failed  string // the commit a rebuild last failed at, so it isn't retried every second
	failure error  // why, for the notice on every page while HEAD is there (taffeta)
	n       int
	// building is the commit a background rebuild is building, so a request
	// while it runs doesn't start another (buckskin).
	building string
}

// current is the site to serve this request from. At HEAD, it looks at most
// once a second whether HEAD has moved; git rev-parse costs a few
// milliseconds. A rebuild goes into a fresh directory, so no request sees half
// a site, and a failed one leaves the last site up. When HEAD has moved, the
// rebuild runs in the background and this request is served the last site
// (buckskin); forced, as by the terminal's rebuild key, it builds and waits.
func (l *live) current(force bool) (*handler, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	var err error
	if force || (l.o.Ref == "HEAD" && time.Since(l.checked) >= time.Second) {
		l.checked = time.Now()
		sha := l.o.Repo.Resolve(l.o.Ref)
		if sha == l.site.Generated.SHA && !force {
			// HEAD came back to what's served, so the page is current again.
			l.failed, l.failure = "", nil
		}
		if force {
			if err = l.rebuild(); err != nil {
				l.failed, l.failure = sha, err
				fmt.Fprintf(os.Stderr, "phoropter: couldn't rebuild at %s, still serving %s: %v\n", l.o.Repo.Short(sha), l.site.Generated.Short, err)
			}
		} else if sha != "" && sha != l.site.Generated.SHA && sha != l.failed && l.building == "" {
			l.building = sha
			go l.rebuildBehind(sha)
		}
	}
	h := &handler{site: l.site, root: l.root, repoDir: l.o.Repo.Dir}
	if l.failure != nil {
		h.stale = &stale{sha: l.failed, short: l.o.Repo.Short(l.failed), err: l.failure}
	}
	return h, err
}

// rebuildBehind builds the new commit without holding the lock, so requests
// go on being served the last site, then swaps it in whole (buckskin).
func (l *live) rebuildBehind(sha string) {
	l.mu.Lock()
	l.n++
	dir := fmt.Sprintf("%s.rebuild-%d", l.o.Out, l.n)
	l.mu.Unlock()
	s, pages, err := Build(l.o.Repo, l.o.Ref, dir, l.o.Store, l.o.Guide)
	l.mu.Lock()
	defer l.mu.Unlock()
	l.building = ""
	if err != nil {
		os.RemoveAll(dir)
		l.failed, l.failure = sha, err
		fmt.Fprintf(os.Stderr, "phoropter: couldn't rebuild at %s, still serving %s: %v\n", l.o.Repo.Short(sha), l.site.Generated.Short, err)
		return
	}
	l.swap(s, dir, pages)
}

func (l *live) rebuild() error {
	l.n++
	dir := fmt.Sprintf("%s.rebuild-%d", l.o.Out, l.n)
	s, pages, err := Build(l.o.Repo, l.o.Ref, dir, l.o.Store, l.o.Guide)
	if err != nil {
		os.RemoveAll(dir)
		return err
	}
	l.swap(s, dir, pages)
	return nil
}

// swap puts a built site in place of the last one, under the lock.
func (l *live) swap(s *Site, dir string, pages int) {
	old := l.root
	l.site, l.root, l.failed, l.failure = s, dir, "", nil
	os.RemoveAll(old)
	// A build checks HEAD again after it, so a commit made during it is noticed.
	l.checked = time.Time{}
	if l.o.OnRebuild != nil {
		l.o.OnRebuild(s, pages)
	}
}

func (l *live) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h, _ := l.current(false)
	h.ServeHTTP(w, r)
}

func Serve(o ServeOptions) (*Served, error) {
	old, _ := filepath.Glob(o.Out + ".rebuild-*")
	for _, d := range old {
		os.RemoveAll(d)
	}
	s, pages, err := Build(o.Repo, o.Ref, o.Out, o.Store, o.Guide)
	if err != nil {
		return nil, err
	}
	h := &live{o: o, site: s, root: o.Out, checked: time.Now()}
	port := o.Port
	var ln net.Listener
	for {
		ln, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
		if err == nil {
			break
		}
		if o.ExactPort || !addrInUse(err) || port >= o.Port+100 {
			return nil, err
		}
		port++
	}
	var handler http.Handler = h
	if o.Front != nil {
		handler = o.Front(h)
	}
	srv := &http.Server{Handler: handler}
	go srv.Serve(ln)
	return &Served{Port: port, URL: fmt.Sprintf("http://localhost:%d/", port), Pages: pages, Site: s, Server: srv, live: h}, nil
}

// handler serves one request from one site.
type handler struct {
	site    *Site
	root    string
	repoDir string
	stale   *stale // HEAD couldn't be built; nil when the site is current
}

var types = map[string]string{".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8"}

func (h *handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	p := r.URL.Path
	if p == "/draft" {
		http.Redirect(w, r, "/draft/", http.StatusMovedPermanently)
		return
	}
	if p == "/draft/" {
		d, err := ReadDraft(h.site, h.repoDir)
		if err != nil {
			text(w, http.StatusInternalServerError, fmt.Sprintf("couldn't read %s: %v\n", DraftFile, err))
			return
		}
		if d == nil {
			text(w, http.StatusNotFound, fmt.Sprintf("no %s in %s\n", DraftFile, h.repoDir))
			return
		}
		send(w, r, "text/html; charset=utf-8", []byte(h.withDraftLink(DraftPage(h.site, d).HTML, "draft/")))
		return
	}
	file := filepath.Join(h.root, filepath.FromSlash(path.Clean("/"+p)))
	root, _ := filepath.Abs(h.root)
	if abs, _ := filepath.Abs(file); !strings.HasPrefix(abs, root) {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	st, err := os.Stat(file)
	if err == nil && st.IsDir() {
		if !strings.HasSuffix(p, "/") {
			http.Redirect(w, r, p+"/", http.StatusMovedPermanently)
			return
		}
		file = filepath.Join(file, "index.html")
		_, err = os.Stat(file)
	}
	if err != nil {
		text(w, http.StatusNotFound, "not found\n")
		return
	}
	body, err := os.ReadFile(file)
	if err != nil {
		text(w, http.StatusNotFound, "not found\n")
		return
	}
	typ, ok := types[filepath.Ext(file)]
	if !ok {
		typ = "application/octet-stream"
	}
	if strings.HasPrefix(typ, "text/html") {
		rel := strings.TrimPrefix(p, "/")
		body = []byte(h.withDraftLink(string(body), rel))
	}
	send(w, r, typ, body)
}

func text(w http.ResponseWriter, code int, msg string) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(code)
	w.Write([]byte(msg))
}

func send(w http.ResponseWriter, r *http.Request, typ string, body []byte) {
	w.Header().Set("Content-Type", typ)
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	if r.Method != http.MethodHead {
		w.Write(body)
	}
}

// stale is a HEAD the server couldn't build, while it serves an older site.
type stale struct {
	sha, short string
	err        error
}

// staleNotice says so under the header, for both readers (taffeta).
func staleNotice(st *stale, served *Site) string {
	return fmt.Sprintf(`<p class="stale" itemscope itemprop="stale">HEAD is at <data itemprop="commit" value="%s"><code>%s</code></data>, which couldn’t be built: <span itemprop="error">%s</span>. This page is from <code>%s</code>, the last commit that built. A new commit tries again, and so does <kbd>r</kbd> and enter where phoropter runs.</p>
`, st.sha, esc(st.short), esc(st.err.Error()), esc(served.Generated.Short))
}

var homeLinkRE = regexp.MustCompile(`(<a class="home-link"[^>]*>home</a>)`)

// withDraftLink: built pages don't know about the draft; the server adds the
// link while it exists, relative to the page they're on. It also
// adds the notice when HEAD couldn't be built.
func (h *handler) withDraftLink(page, here string) string {
	dir := here
	if !strings.HasSuffix(here, "/") && here != "" {
		dir = here[:strings.LastIndex(here, "/")+1]
	}
	var links []string
	if HasDraft(h.repoDir) {
		links = append(links, fmt.Sprintf(`<a rel="draft" href="%s">draft</a>`, Rel(dir, "draft/")))
	}
	if HasDraft(h.repoDir) {
		page = strings.Replace(page, welcomeStart, welcomeDraft(Rel(dir, "draft/")), 1)
	}
	page = homeLinkRE.ReplaceAllString(page, "$1\n"+strings.Join(links, "\n"))
	// Every page it serves says it's local, so it can't be mistaken for the
	// published site (pongee). A built page never has this.
	page = strings.Replace(page, `<header class="provenance" itemscope>`, `<header class="provenance local" itemscope>`, 1)
	page = strings.Replace(page, `<span class="links">`, `<span class="links"><span class="local-badge" itemprop="served">local</span>`, 1)
	if h.stale != nil {
		page = strings.Replace(page, "</header>\n", "</header>\n"+staleNotice(h.stale, h.site), 1)
	}
	return page
}

// wsaeaddrinuse is Windows's "address in use", which isn't syscall.EADDRINUSE
// there (chiffon).
const wsaeaddrinuse = syscall.Errno(10048)

// addrInUse says a listen failed because the port is taken, on any system.
func addrInUse(err error) bool {
	return errors.Is(err, syscall.EADDRINUSE) || errors.Is(err, wsaeaddrinuse)
}
