package workshop

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// genappe: a person's own key bindings live in the settings file, and saving
// the theme (a PUT with only what changed) keeps them.
func TestSavingTheThemeKeepsKeys(t *testing.T) {
	path := filepath.Join(t.TempDir(), "settings.json")
	os.WriteFile(path, []byte(`{"bookmarks":[],"renderers":{},"keys":{"trail.start":"g"}}`), 0o644)
	w := &Workshop{Settings: path}
	rw := httptest.NewRecorder()
	w.handlePutSettings(rw, httptest.NewRequest(http.MethodPut, "/api/settings", strings.NewReader(`{"theme":"dark"}`)))
	if rw.Code != 200 {
		t.Fatalf("PUT: %d %s", rw.Code, rw.Body)
	}
	s, err := w.ReadSettings()
	if err != nil {
		t.Fatal(err)
	}
	if s.Theme != "dark" || s.Keys["trail.start"] != "g" {
		t.Errorf("after saving the theme: %+v", s)
	}
}
