package workshop

import (
	"bytes"
	"encoding/json"
	"net/http/httptest"
	"testing"
)

// rateen: no token and a stale token are both refused, and only the stale one
// says the server restarted.
func TestAStaleTokenSaysTheServerRestarted(t *testing.T) {
	w := testWorkshop(t)
	ask := func(token string) (int, map[string]any) {
		req := httptest.NewRequest("POST", "/api/lenses", bytes.NewReader([]byte(`{"action":"list"}`)))
		if token != "" {
			req.Header.Set(TokenHeader, token)
		}
		rec := httptest.NewRecorder()
		w.Handler().ServeHTTP(rec, req)
		var got map[string]any
		json.Unmarshal(rec.Body.Bytes(), &got)
		return rec.Code, got
	}
	code, got := ask("")
	if code != 403 || got["stale"] != nil || got["error"] != "Only from the workshop's own page." {
		t.Errorf("no token: %d %v", code, got)
	}
	earlier := New(w.Dir, "test").Token
	code, got = ask(earlier)
	if code != 403 || got["stale"] != true || got["error"] != "The server restarted since this page loaded: reload it." {
		t.Errorf("an earlier server's token: %d %v", code, got)
	}
	if code, _ = ask(w.Token); code != 200 {
		t.Errorf("this server's token answered %d", code)
	}
}
