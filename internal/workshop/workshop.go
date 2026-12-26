// Package workshop is phoropter's workshop (serge): phoropter-ui's back end,
// served beside the record at /s/ by the same binary. It reads the repository
// through git, never changing it, and writes only into drafts/ and its own
// settings file. It's its own package, apart from the record's
// (internal/site), so the line between them is in the code as well as the
// path: nothing here renders the record, and the record never calls in.
package workshop

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"os"
	"os/exec"
	"strings"
)

// TokenHeader carries the token every workshop endpoint requires. Only the
// workshop's own page holds it, and no form can set a header, so nothing on
// the record's pages can call in (serge).
const TokenHeader = "X-Phoropter-Workshop"

// Workshop serves the endpoints for one repository.
type Workshop struct {
	Dir      string // the top of the repository's working tree
	Token    string // made fresh each time the server starts
	Settings string // the settings file's path; "" for the default
	// Local is the record's own site for the sites list: its title and URL.
	LocalTitle, LocalURL string
	// Hello is what `phoropter hello` prints, from the site being served (vicuna).
	Hello func() string
}

func New(dir, title string) *Workshop {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return &Workshop{Dir: dir, Token: hex.EncodeToString(b), LocalTitle: title, LocalURL: "/"}
}

// Allowed: the request carries this server's token.
func (w *Workshop) Allowed(r *http.Request) bool {
	got := r.Header.Get(TokenHeader)
	return got != "" && subtle.ConstantTimeCompare([]byte(got), []byte(w.Token)) == 1
}

// Stale: the request carries a token, but not this server's: a workshop page
// loaded before the server restarted (rateen).
func (w *Workshop) Stale(r *http.Request) bool {
	return r.Header.Get(TokenHeader) != "" && !w.Allowed(r)
}

// Handler serves /api/…: every path needs the token, reads included, since
// they read any file at any commit.
func (w *Workshop) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/sites", w.handleSites)
	mux.HandleFunc("GET /api/hello", w.handleHello)
	mux.HandleFunc("GET /api/settings", w.handleGetSettings)
	mux.HandleFunc("PUT /api/settings", w.handlePutSettings)
	mux.HandleFunc("POST /api/files", w.handleFiles)
	mux.HandleFunc("POST /api/commits", w.handleCommits)
	mux.HandleFunc("POST /api/code", w.handleCode)
	mux.HandleFunc("POST /api/notes", w.handleNotes)
	mux.HandleFunc("POST /api/lenses", w.handleLenses)
	mux.HandleFunc("POST /api/reference", w.handleReference)
	return http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		rw.Header().Set("Cache-Control", "no-store")
		if w.Stale(r) {
			reply(rw, http.StatusForbidden, map[string]any{"error": "The server restarted since this page loaded: reload it.", "stale": true})
			return
		}
		if !w.Allowed(r) {
			reply(rw, http.StatusForbidden, map[string]string{"error": "Only from the workshop's own page."})
			return
		}
		mux.ServeHTTP(rw, r)
	})
}

// reply writes body as JSON with status.
func reply(rw http.ResponseWriter, status int, body any) {
	rw.Header().Set("Content-Type", "application/json")
	rw.WriteHeader(status)
	json.NewEncoder(rw).Encode(body)
}

func fail(rw http.ResponseWriter, status int, why string) {
	reply(rw, status, map[string]string{"error": why})
}

// git runs git in the repository, reading only.
func (w *Workshop) git(args ...string) ([]byte, error) {
	cmd := exec.Command("git", args...)
	cmd.Dir = w.Dir
	return cmd.Output()
}

// gitErr is git's stderr when it fails, trimmed.
func gitErr(err error) string {
	if e, ok := err.(*exec.ExitError); ok {
		return strings.TrimSpace(string(e.Stderr))
	}
	if err != nil {
		return err.Error()
	}
	return ""
}

// Author is who a note says wrote it: the settings' author, else git's
// user.name, saved the first time (dimity).
func (w *Workshop) Author() string {
	s, _ := w.ReadSettings()
	if s.Author != "" {
		return s.Author
	}
	name := ""
	if out, err := w.git("config", "user.name"); err == nil {
		name = strings.TrimSpace(string(out))
	}
	if name == "" {
		name = "someone"
	}
	s.Author = name
	w.WriteSettings(s)
	return name
}

// writeInDrafts writes a file in drafts/, but never through a symbolic link:
// a lens that's a link could otherwise send a write outside the repository
// (serge, from the port's review).
func writeInDrafts(path string, data []byte, perm os.FileMode) error {
	if fi, err := os.Lstat(path); err == nil && fi.Mode()&os.ModeSymlink != 0 {
		return refuse(400, path+" is a link; the workshop writes only files of its own.")
	}
	return os.WriteFile(path, data, perm)
}

// handleHello: hello's text, for the workshop's "more" (vicuna).
func (w *Workshop) handleHello(rw http.ResponseWriter, r *http.Request) {
	if w.Hello == nil {
		fail(rw, 404, "hello isn't available here")
		return
	}
	rw.Header().Set("Content-Type", "text/markdown; charset=utf-8")
	rw.Write([]byte(w.Hello()))
}
