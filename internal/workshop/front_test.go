package workshop

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
)

// serge: one origin, and the line held by the browser: the record's pages
// can't run, post or frame; the workshop's page can't be framed; nothing
// reaches the workshop's endpoints without the token its page carries.
func TestSergeFront(t *testing.T) {
	record := http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) { rw.Write([]byte("record " + r.URL.Path)) })
	w := New(t.TempDir(), "x")
	w.Settings = filepath.Join(t.TempDir(), "settings.json")
	dist := fstest.MapFS{
		"index.html":    {Data: []byte("<!doctype html><html lang=\"en\"><head><title>phoropter workshop</title></head><body></body></html>")},
		"assets/app.js": {Data: []byte("console.log(1)")},
	}
	front := Front(record, w.Serve(dist, []byte("credit")))
	get := func(path string, header map[string]string) *httptest.ResponseRecorder {
		r := httptest.NewRequest("GET", path, nil)
		for k, v := range header {
			r.Header.Set(k, v)
		}
		rec := httptest.NewRecorder()
		front.ServeHTTP(rec, r)
		return rec
	}

	if rec := get("/plans/x/", nil); rec.Header().Get("Content-Security-Policy") != CSPRecord || rec.Body.String() != "record /plans/x/" {
		t.Errorf("a record page carries the record's policy: %v %q", rec.Header(), rec.Body)
	}
	page := get("/s/", nil)
	if page.Header().Get("Content-Security-Policy") != CSPWorkshop || !strings.Contains(page.Body.String(), `<meta name="phoropter-workshop" content="`+w.Token+`">`) || !strings.Contains(page.Body.String(), `data-theme="system"`) {
		t.Errorf("the workshop's page carries the token and theme, and can't be framed:\n%v\n%s", page.Header(), page.Body)
	}
	if !strings.Contains(page.Body.String(), "<title>x · workshop</title>") {
		t.Errorf("the tab says which repository first (tarpaulin)")
	}
	if rec := get("/s/local/plans/x/", nil); !strings.Contains(rec.Body.String(), w.Token) {
		t.Errorf("a path the client routes is the workshop's page")
	}
	if rec := get("/s/assets/app.js", nil); rec.Body.String() != "console.log(1)" {
		t.Errorf("the build's files are served: %q", rec.Body)
	}
	if rec := get("/s/credits", nil); rec.Body.String() != "credit" {
		t.Errorf("the icons' credit is served")
	}
	if rec := get("/api/sites", nil); rec.Code != http.StatusForbidden {
		t.Errorf("no token, no answer: %d", rec.Code)
	}
	if rec := get("/api/sites", map[string]string{TokenHeader: "wrong"}); rec.Code != http.StatusForbidden {
		t.Errorf("a wrong token, no answer: %d", rec.Code)
	}
	if rec := get("/api/sites", map[string]string{TokenHeader: w.Token}); rec.Code != 200 || !strings.Contains(rec.Body.String(), `"local":true`) {
		t.Errorf("the token gets an answer: %d %s", rec.Code, rec.Body)
	}
	if New(t.TempDir(), "y").Token == w.Token {
		t.Errorf("each server makes its own token")
	}

	alone := Front(record, nil)
	rec := httptest.NewRecorder()
	alone.ServeHTTP(rec, httptest.NewRequest("GET", "/s/", nil))
	if rec.Code != http.StatusNotFound || rec.Header().Get("Content-Security-Policy") != CSPRecord {
		t.Errorf("--no-workshop serves no workshop: %d", rec.Code)
	}
}

func TestSergeSettingsMoveHome(t *testing.T) {
	cfg := t.TempDir()
	t.Setenv("XDG_CONFIG_HOME", cfg)
	w := New(t.TempDir(), "x")
	old := filepath.Join(cfg, "phoropter-ui", "settings.json")
	w2 := &Workshop{Settings: old}
	if err := w2.WriteSettings(Settings{Author: "Pat", Theme: "dark", Bookmarks: []Bookmark{}, Renderers: map[string]string{}}); err != nil {
		t.Fatal(err)
	}
	s, _ := w.ReadSettings()
	if s.Author != "Pat" || s.Theme != "dark" {
		t.Errorf("the old file is read until the new one exists: %+v", s)
	}
	s.Theme = "light"
	w.WriteSettings(s)
	s, _ = w.ReadSettings()
	if s.Theme != "light" {
		t.Errorf("then the new one is: %+v", s)
	}
	if _, err := w2.ReadSettings(); err != nil {
		t.Fatal(err)
	}
}

// serge, from the port's review: the workshop never writes through a link,
// and a lens's notes or the focus link aren't saved as lenses.
func TestSergeNoWritesThroughLinks(t *testing.T) {
	dir := t.TempDir()
	outside := filepath.Join(t.TempDir(), "outside.md")
	os.WriteFile(outside, []byte("# Outside\n"), 0o644)
	os.MkdirAll(filepath.Join(dir, "drafts", "lenses"), 0o755)
	os.Symlink(outside, filepath.Join(dir, "drafts", "lenses", "linked.md"))
	os.WriteFile(filepath.Join(dir, "drafts", "lenses", "a.notes.md"), []byte("# Notes\n"), 0o644)
	w := New(dir, "x")
	w.Settings = filepath.Join(t.TempDir(), "settings.json")
	h := w.Handler()
	save := func(file, text string) int {
		body := fmt.Sprintf(`{"action":"save","file":%q,"text":"# Changed\n","sha256":%q}`, file, SHA256Hex(text))
		r := httptest.NewRequest("POST", "/api/lenses", strings.NewReader(body))
		r.Header.Set(TokenHeader, w.Token)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, r)
		return rec.Code
	}
	if code := save("drafts/lenses/linked.md", "# Outside\n"); code < 400 {
		t.Errorf("a save through a link is refused: %d", code)
	}
	if b, _ := os.ReadFile(outside); string(b) != "# Outside\n" {
		t.Errorf("the file outside is untouched: %q", b)
	}
	if code := save("drafts/lenses/a.notes.md", "# Notes\n"); code != 400 {
		t.Errorf("a notes file isn't saved as a lens: %d", code)
	}
	if code := save("drafts/lenses/focus.md", ""); code != 400 {
		t.Errorf("the focus link isn't saved as a lens: %d", code)
	}
}
