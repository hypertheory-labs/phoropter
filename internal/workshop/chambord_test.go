package workshop

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// chambord: each list's order lives in the settings file, saving one list's
// order keeps the others', and saving the theme keeps them all.
func TestSortOrdersAreKeptPerList(t *testing.T) {
	path := filepath.Join(t.TempDir(), "settings.json")
	os.WriteFile(path, []byte(`{"bookmarks":[],"renderers":{},"sort":{"plans":"date-desc"}}`), 0o644)
	w := &Workshop{Settings: path}
	for _, body := range []string{`{"sort":{"files":"entries-desc"}}`, `{"theme":"dark"}`} {
		rw := httptest.NewRecorder()
		w.handlePutSettings(rw, httptest.NewRequest(http.MethodPut, "/api/settings", strings.NewReader(body)))
		if rw.Code != 200 {
			t.Fatalf("PUT %s: %d %s", body, rw.Code, rw.Body)
		}
	}
	s, err := w.ReadSettings()
	if err != nil {
		t.Fatal(err)
	}
	if s.Sort["plans"] != "date-desc" || s.Sort["files"] != "entries-desc" || s.Theme != "dark" {
		t.Errorf("after saving a list's order and the theme: %+v", s)
	}
}
