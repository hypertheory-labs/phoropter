package workshop

import (
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
)

// Settings live in a file, not the browser: over ssh the browser is on another
// machine (cambric). It moved from ~/.config/phoropter-ui/ (serge), and the old
// file is read until the new one exists.
type Settings struct {
	Bookmarks []Bookmark        `json:"bookmarks"`
	Renderers map[string]string `json:"renderers"`
	Author    string            `json:"author,omitempty"`
	LastLens  string            `json:"lastLens,omitempty"`
	Theme     string            `json:"theme,omitempty"` // "system" when absent
	// Keys are a person's own key bindings, command to key (genappe); the
	// client checks them. Kept here so saving the theme doesn't drop them.
	Keys map[string]string `json:"keys,omitempty"`
	// Sort is the order chosen for each of the record's lists, list to order,
	// "plans": "date-desc" (chambord); the client reads and writes it.
	Sort map[string]string `json:"sort,omitempty"`
}

type Bookmark struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	URL   string `json:"url"`
}

// ConfigDir is where a person's own files are: settings, and how-i-work.md (vicuna).
func ConfigDir() string {
	if d := os.Getenv("XDG_CONFIG_HOME"); d != "" {
		return d
	}
	home, _ := os.UserHomeDir()
	return filepath.Join(home, ".config")
}

func (w *Workshop) settingsPath() string {
	if w.Settings != "" {
		return w.Settings
	}
	return filepath.Join(ConfigDir(), "phoropter", "settings.json")
}

// ReadSettings reads the file, the old one when the new isn't there yet, or
// the defaults.
func (w *Workshop) ReadSettings() (Settings, error) {
	s := Settings{Bookmarks: []Bookmark{}, Renderers: map[string]string{}}
	paths := []string{w.settingsPath()}
	if w.Settings == "" {
		paths = append(paths, filepath.Join(ConfigDir(), "phoropter-ui", "settings.json"))
	}
	for _, p := range paths {
		b, err := os.ReadFile(p)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return s, err
		}
		if err := json.Unmarshal(b, &s); err != nil {
			return s, err
		}
		if s.Bookmarks == nil {
			s.Bookmarks = []Bookmark{}
		}
		if s.Renderers == nil {
			s.Renderers = map[string]string{}
		}
		return s, nil
	}
	return s, nil
}

// WriteSettings writes the new file whole, through a temporary one.
func (w *Workshop) WriteSettings(s Settings) error {
	p := w.settingsPath()
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		return err
	}
	b, _ := json.MarshalIndent(s, "", "  ")
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, append(b, '\n'), 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}

func (w *Workshop) handleGetSettings(rw http.ResponseWriter, r *http.Request) {
	s, err := w.ReadSettings()
	if err != nil {
		fail(rw, 500, err.Error())
		return
	}
	reply(rw, 200, s)
}

// handlePutSettings merges only what changed into the file as it is now: the
// client's copy can be stale, and the server writes settings too.
func (w *Workshop) handlePutSettings(rw http.ResponseWriter, r *http.Request) {
	s, err := w.ReadSettings()
	if err != nil {
		fail(rw, 500, err.Error())
		return
	}
	body, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err := json.Unmarshal(body, &s); err != nil {
		fail(rw, 400, "Not settings: "+err.Error())
		return
	}
	if err := w.WriteSettings(s); err != nil {
		fail(rw, 500, err.Error())
		return
	}
	reply(rw, 200, s)
}

var htmlTagRE = regexp.MustCompile(`<html\b([^>]*)>`)
var dataThemeRE = regexp.MustCompile(`\s*data-theme="[^"]*"`)

// Themed puts the saved theme on <html>, so the first paint is right (boucle).
func (w *Workshop) Themed(page string) string {
	s, _ := w.ReadSettings()
	theme := s.Theme
	if theme == "" {
		theme = "system"
	}
	return htmlTagRE.ReplaceAllStringFunc(page, func(tag string) string {
		attrs := htmlTagRE.FindStringSubmatch(tag)[1]
		return `<html` + dataThemeRE.ReplaceAllString(attrs, "") + ` data-theme="` + theme + `">`
	})
}
