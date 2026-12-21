package workshop

import (
	"encoding/json"
	"io"
	"net/http"
	"regexp"
	"strings"
)

// Site is a tab in the workshop: the record served here, or a bookmark to a
// published site, which the browser reads itself; the server never fetches
// (bombazine's premise, kept by serge).
type Site struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	URL   string `json:"url"`
	Local bool   `json:"local"` // only the local site takes notes and lenses
}

type sitesBody struct {
	Sites []Site `json:"sites"`
	Repo  string `json:"repo"`
}

func (w *Workshop) handleSites(rw http.ResponseWriter, r *http.Request) {
	s, err := w.ReadSettings()
	if err != nil {
		fail(rw, 500, err.Error())
		return
	}
	body := sitesBody{Sites: []Site{{ID: "local", Title: w.LocalTitle, URL: w.LocalURL, Local: true}}, Repo: w.Dir}
	for _, b := range s.Bookmarks {
		url := b.URL
		if !strings.HasSuffix(url, "/") {
			url += "/"
		}
		body.Sites = append(body.Sites, Site{ID: b.ID, Title: b.Title, URL: url})
	}
	reply(rw, 200, body)
}

func readJSON(r *http.Request, into any) error {
	b, err := io.ReadAll(io.LimitReader(r.Body, 4<<20))
	if err != nil {
		return err
	}
	if len(strings.TrimSpace(string(b))) == 0 {
		return nil
	}
	return json.Unmarshal(b, into)
}

// handleFiles: the repository's files as git tracks them, for `#` (sendal).
// Paths, not contents.
func (w *Workshop) handleFiles(rw http.ResponseWriter, r *http.Request) {
	out, err := w.git("ls-files", "-z")
	if err != nil {
		fail(rw, 500, "git couldn't list the files.")
		return
	}
	files := []string{}
	for _, f := range strings.Split(string(out), "\x00") {
		if f != "" {
			files = append(files, f)
		}
	}
	reply(rw, 200, map[string][]string{"files": files})
}

// SafePath: a repository-relative path with no way out of it (moquette).
func SafePath(p string) bool {
	if p == "" || strings.HasPrefix(p, "/") || strings.Contains(p, "\\") {
		return false
	}
	for _, part := range strings.Split(p, "/") {
		if part == ".." || part == "" {
			return false
		}
	}
	return true
}

var safeCommitRE = regexp.MustCompile(`^[0-9a-f]{4,40}$`)

func SafeCommit(c string) bool { return safeCommitRE.MatchString(c) }

type CommitInfo struct {
	SHA     string `json:"sha"`
	Date    string `json:"date"`
	Subject string `json:"subject"`
}

// ParseLog reads `git log --format=%H%x09%cI%x09%s`.
func ParseLog(out string) []CommitInfo {
	cs := []CommitInfo{}
	for _, l := range strings.Split(out, "\n") {
		if l == "" {
			continue
		}
		f := strings.SplitN(l, "\t", 3)
		for len(f) < 3 {
			f = append(f, "")
		}
		cs = append(cs, CommitInfo{SHA: f[0], Date: f[1], Subject: f[2]})
	}
	return cs
}

// handleCommits: each commit's date and subject, for the timeline (bourette).
func (w *Workshop) handleCommits(rw http.ResponseWriter, r *http.Request) {
	var body struct {
		SHAs []string `json:"shas"`
	}
	if err := readJSON(r, &body); err != nil {
		fail(rw, 400, err.Error())
		return
	}
	seen := map[string]bool{}
	var asked []string
	for _, s := range body.SHAs {
		if SafeCommit(s) && !seen[s] && len(asked) < 200 {
			seen[s] = true
			asked = append(asked, s)
		}
	}
	if len(asked) == 0 {
		reply(rw, 200, map[string][]CommitInfo{"commits": {}})
		return
	}
	out, err := w.git(append([]string{"log", "--no-walk", "--format=%H%x09%cI%x09%s"}, asked...)...)
	if err != nil {
		reply(rw, 200, map[string][]CommitInfo{"commits": {}})
		return
	}
	reply(rw, 200, map[string][]CommitInfo{"commits": ParseLog(string(out))})
}

const maxCodeBytes = 2_000_000

// handleCode: a file's text at a commit, for the overlay (moquette).
func (w *Workshop) handleCode(rw http.ResponseWriter, r *http.Request) {
	var body struct{ Path, Commit string }
	if err := readJSON(r, &body); err != nil {
		fail(rw, 400, err.Error())
		return
	}
	if !SafePath(body.Path) {
		fail(rw, 400, "Not a path in the repository: "+body.Path)
		return
	}
	if !SafeCommit(body.Commit) {
		fail(rw, 400, "Not a commit: "+body.Commit)
		return
	}
	out, err := w.git("show", body.Commit+":"+body.Path)
	if err != nil {
		why := gitErr(err)
		if why == "" {
			why = "git couldn't show it."
		}
		fail(rw, 404, why)
		return
	}
	if len(out) > maxCodeBytes {
		fail(rw, 413, "That file is too big to show here.")
		return
	}
	reply(rw, 200, map[string]string{"text": string(out)})
}
