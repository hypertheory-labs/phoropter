package workshop

import (
	"html"
	"io/fs"
	"net/http"
	"path"
	"strings"
)

// CSPRecord is every response outside the workshop (serge): the record's
// pages render a plan's raw HTML, so nothing on them may run a script, post a
// form, or frame anything, the workshop least of all.
const CSPRecord = "script-src 'none'; form-action 'none'; frame-src 'none'"

// CSPWorkshop: the workshop's own page can't be framed, so nothing can lay it
// invisibly over something worth clicking (phoropter-ui's agent, on #2).
const CSPWorkshop = "frame-ancestors 'none'"

// IsWorkshopPath: the paths the workshop answers, /s/ and its endpoints.
func IsWorkshopPath(p string) bool {
	return p == "/s" || strings.HasPrefix(p, "/s/") || strings.HasPrefix(p, "/api/")
}

// Serve is the workshop: its endpoints at /api/, and at /s/ the client built
// into dist (ui/dist, embedded in the binary), with the icons' credit at
// /s/credits. Any other path under /s/ is the client's to route.
func (w *Workshop) Serve(dist fs.FS, credits []byte) http.Handler {
	api := w.Handler()
	return http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		p := r.URL.Path
		if strings.HasPrefix(p, "/api/") {
			api.ServeHTTP(rw, r)
			return
		}
		rw.Header().Set("Content-Security-Policy", CSPWorkshop)
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			rw.Header().Set("Allow", "GET, HEAD")
			rw.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if p == "/s" {
			http.Redirect(rw, r, "/s/", http.StatusMovedPermanently)
			return
		}
		rest := strings.TrimPrefix(p, "/s/")
		if rest == "credits" {
			rw.Header().Set("Content-Type", "text/plain; charset=utf-8")
			rw.Write(credits)
			return
		}
		if rest != "" && rest != "index.html" {
			name := path.Clean(rest)
			if f, err := fs.Stat(dist, name); err == nil && !f.IsDir() {
				http.ServeFileFS(rw, r, dist, name)
				return
			}
		}
		page, err := fs.ReadFile(dist, "index.html")
		if err != nil {
			http.Error(rw, "this binary was built without the workshop's client (ui/dist)", http.StatusNotFound)
			return
		}
		rw.Header().Set("Content-Type", "text/html; charset=utf-8")
		rw.Header().Set("Cache-Control", "no-store")
		rw.Write([]byte(w.Page(string(page))))
	})
}

// Page is the client's index.html with this server's token on it and the
// saved theme on <html>.
func (w *Workshop) Page(index string) string {
	// The client's assets are relative to s/ (aerophane), and any address under it is the client's.
	meta := `<base href="/s/">` + "\n    " + `<meta name="phoropter-workshop" content="` + html.EscapeString(w.Token) + `">`
	// The tab says which repository before the client says more (tarpaulin).
	index = strings.Replace(index, "<title>phoropter workshop</title>", "<title>"+html.EscapeString(w.LocalTitle)+" · workshop</title>", 1)
	return w.Themed(strings.Replace(index, "<head>", "<head>\n    "+meta, 1))
}

// Front is what phoropter serves: the workshop's paths to the workshop (none,
// with --no-workshop), and everything else to the record, with the record's
// policy on it. The record never links into /s/; the browser keeps the rest
// of the line.
func Front(record, workshop http.Handler) http.Handler {
	return http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		if IsWorkshopPath(r.URL.Path) {
			if workshop == nil {
				rw.Header().Set("Content-Security-Policy", CSPRecord)
				http.Error(rw, "this phoropter serves the record alone (--no-workshop)", http.StatusNotFound)
				return
			}
			workshop.ServeHTTP(rw, r)
			return
		}
		rw.Header().Set("Content-Security-Policy", CSPRecord)
		record.ServeHTTP(rw, r)
	})
}
