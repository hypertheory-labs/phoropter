package workshop

// What phoropter-ui's server/guards_test.ts checked of notes, lenses and
// reference (the same-origin half is the token's now, in Handler), and the
// endpoints' behaviour through HTTP: writes only into drafts/, refused when what
// the page read has moved.

import (
	"bytes"
	"encoding/json"
	"io/fs"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"testing"
)

const chiffon = "# Chiffon\n\n## Decision: Lenses live in `drafts/lenses/`\n\nBecause.\n\n## Guess: Plain one\n"

const guardDraft = "# A draft\n\n## Decision: Notes go beside it\n\n### Question: Which `side`?\n**If unanswered:** left.\n"

func testWorkshop(t *testing.T) *Workshop {
	t.Helper()
	dir := t.TempDir()
	write := func(rel, text string) {
		p := filepath.Join(dir, rel)
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	write("README.md", "# readme\n")
	write(".gitignore", "drafts/\n")
	write("plans/2026-12-13-chiffon.md", chiffon)
	write("plans/2026-12-13-chiffon.as-built.md", "# As built\n\n## Decision: Built as said\n")
	write("drafts/plan.draft.md", guardDraft)
	for _, args := range [][]string{
		{"init", "-q"}, {"config", "user.name", "Tester"}, {"config", "user.email", "t@example.com"},
		{"add", "."}, {"commit", "-q", "-m", "first"},
	} {
		cmd := exec.Command("git", args...)
		cmd.Dir = dir
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	w := New(dir, "test")
	w.Settings = filepath.Join(t.TempDir(), "settings.json")
	return w
}

func call(t *testing.T, w *Workshop, path string, body any, token bool) (int, map[string]any) {
	t.Helper()
	b, _ := json.Marshal(body)
	req := httptest.NewRequest("POST", path, bytes.NewReader(b))
	if token {
		req.Header.Set(TokenHeader, w.Token)
	}
	rec := httptest.NewRecorder()
	w.Handler().ServeHTTP(rec, req)
	var got map[string]any
	json.Unmarshal(rec.Body.Bytes(), &got)
	return rec.Code, got
}

// tree is every file and link under dir but .git, with its contents.
func tree(t *testing.T, dir string) map[string]string {
	out := map[string]string{}
	filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if d.IsDir() && d.Name() == ".git" {
			return filepath.SkipDir
		}
		rel, _ := filepath.Rel(dir, p)
		if d.Type()&fs.ModeSymlink != 0 {
			l, _ := os.Readlink(p)
			out[rel] = "-> " + l
		} else if !d.IsDir() {
			b, _ := os.ReadFile(p)
			out[rel] = string(b)
		}
		return nil
	})
	return out
}

func TestWritesRefuseWithoutToken(t *testing.T) {
	w := testWorkshop(t)
	before := tree(t, w.Dir)
	for _, c := range []struct {
		path string
		body any
	}{
		{"/api/notes", map[string]any{"target": map[string]any{"kind": "draft", "sha256": SHA256Hex(guardDraft)}, "action": "comment", "text": "hi"}},
		{"/api/lenses", map[string]any{"action": "create", "name": "a", "intro": ""}},
		{"/api/lenses", map[string]any{"action": "list"}},
		{"/api/reference", map[string]any{"kind": "plan", "file": "plans/2026-12-13-chiffon.md"}},
	} {
		if code, _ := call(t, w, c.path, c.body, false); code != 403 {
			t.Errorf("%s %v answered %d without the token", c.path, c.body, code)
		}
	}
	eq(t, tree(t, w.Dir), before)
}

func TestPathsOutOfPlaceRefused(t *testing.T) {
	w := testWorkshop(t)
	before := tree(t, w.Dir)
	lensA := map[string]any{"file": "drafts/lenses/a.md"}
	climbs := []struct {
		path string
		body map[string]any
	}{
		{"/api/lenses", map[string]any{"action": "save", "file": "drafts/lenses/../../plans/x.md", "text": "x", "sha256": "x"}},
		{"/api/lenses", map[string]any{"action": "read", "file": "drafts/lenses/../../server/app.ts"}},
		{"/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"file": "drafts/../plans/x.md"}, "plan": "plans/2026-12-13-chiffon.md"}},
		{"/api/lenses", map[string]any{"action": "append", "lens": lensA, "plan": "plans/../server/app.ts"}},
		{"/api/lenses", map[string]any{"action": "focus", "file": "drafts/lenses/../../README.md"}},
		// matelasse: a plain reference stays a file in the repository, never in drafts/ or .git/.
		{"/api/lenses", map[string]any{"action": "append", "lens": lensA, "reference": "../etc/passwd"}},
		{"/api/lenses", map[string]any{"action": "append", "lens": lensA, "reference": "/etc/passwd"}},
		{"/api/lenses", map[string]any{"action": "append", "lens": lensA, "reference": "drafts/lenses/focus.md"}},
		{"/api/lenses", map[string]any{"action": "append", "lens": lensA, "reference": ".git/config"}},
		{"/api/notes", map[string]any{"target": map[string]any{"kind": "plan", "file": "plans/../README.md"}, "action": "comment", "text": "x"}},
		{"/api/notes", map[string]any{"target": map[string]any{"kind": "lens", "file": "drafts/lenses/../../README.md", "sha256": ""}, "action": "lens-list"}},
		{"/api/reference", map[string]any{"kind": "plan", "file": "plans/../README.md"}},
		// A landed plan takes no notes (lisse), even one that's there.
		{"/api/notes", map[string]any{"target": map[string]any{"kind": "plan", "file": "plans/2026-12-13-chiffon.md"}, "action": "comment", "text": "x"}},
		// A lens's notes aren't a lens.
		{"/api/notes", map[string]any{"target": map[string]any{"kind": "lens", "file": "drafts/lenses/a.notes.md", "sha256": ""}, "action": "lens-add", "label": "", "text": "x"}},
	}
	for _, c := range climbs {
		code, got := call(t, w, c.path, c.body, true)
		if code < 400 || code >= 500 {
			t.Errorf("%s %v answered %d: %v", c.path, c.body, code, got)
		}
	}
	eq(t, tree(t, w.Dir), before)
}

func TestDraftNotes(t *testing.T) {
	w := testWorkshop(t)
	draft := map[string]any{"kind": "draft", "sha256": SHA256Hex(guardDraft)}
	notesPath := filepath.Join(w.Dir, "drafts", "plan.draft.notes.md")

	code, got := call(t, w, "/api/notes", map[string]any{"target": map[string]any{"kind": "draft", "sha256": "old"}, "action": "comment", "text": "hi"}, true)
	eq(t, code, 409, got)
	if _, err := os.Stat(notesPath); err == nil {
		t.Fatal("a stale comment was written")
	}

	code, _ = call(t, w, "/api/notes", map[string]any{"target": draft, "action": "comment", "entry": map[string]any{"kind": "Decision", "title": "Notes go beside it"}, "text": " Why? "}, true)
	eq(t, code, 200)
	code, _ = call(t, w, "/api/notes", map[string]any{"target": draft, "action": "answer", "prompt": map[string]any{"kind": "question", "text": "Which side?"}, "answer": map[string]any{"kind": "Question", "text": "Right."}}, true)
	eq(t, code, 200)
	b, _ := os.ReadFile(notesPath)
	sum := SHA256Hex(strings.TrimSuffix(guardDraft, "\n"))[:12]
	eq(t, string(b), "# Notes on plan.draft.md\n<!-- annotates: plan.draft.md sha256:"+sum+" -->\n\n"+
		"## L3 — Tester\n> ## Decision: Notes go beside it\n\nWhy?\n\n"+
		"## Question: Which `side`?\n**Answer:** Right.\n")
	eq(t, tree(t, w.Dir)["drafts/plan.draft.md"], guardDraft, "the draft itself is never written")

	for _, bad := range []map[string]any{
		{"action": "comment", "entry": map[string]any{"kind": "Decision", "title": "Nothing like it"}, "text": "x"},
		{"action": "comment", "text": "   "},
		{"action": "answer", "prompt": map[string]any{"kind": "Affirm", "text": "Which side?"}, "answer": map[string]any{"kind": "Affirm", "yes": true}},
		{"action": "answer", "prompt": map[string]any{"kind": "Question", "text": "Which side?"}, "answer": map[string]any{"kind": "Question", "text": ""}},
		{"action": "edit", "note": map[string]any{"heading": "L3 — Tester", "quote": "## Decision: Notes go beside it"}, "text": ""},
		{"action": "delete", "note": map[string]any{"heading": "L4 — Tester", "quote": ""}},
		{"action": "unheard-of"},
	} {
		bad["target"] = draft
		if code, got := call(t, w, "/api/notes", bad, true); code < 400 || code >= 500 {
			t.Errorf("%v answered %d: %v", bad, code, got)
		}
	}
	after, _ := os.ReadFile(notesPath)
	eq(t, string(after), string(b), "a refused request leaves the notes as they were")

	note := map[string]any{"heading": "L3 — Tester", "quote": "## Decision: Notes go beside it"}
	code, _ = call(t, w, "/api/notes", map[string]any{"target": draft, "action": "edit", "note": note, "text": "Why, really?"}, true)
	eq(t, code, 200)
	_, got = call(t, w, "/api/notes", map[string]any{"target": draft, "action": "read", "note": note}, true)
	eq(t, got["text"], any("Why, really?"))
	call(t, w, "/api/notes", map[string]any{"target": draft, "action": "delete", "note": note}, true)
	code, _ = call(t, w, "/api/notes", map[string]any{"target": draft, "action": "delete", "note": map[string]any{"heading": "Question: Which `side`?", "quote": ""}}, true)
	eq(t, code, 200)
	if _, err := os.Stat(notesPath); err == nil {
		t.Error("with no notes left, the file should go")
	}
	eq(t, len(gitStatus(t, w)), 0)
}

func gitStatus(t *testing.T, w *Workshop) string {
	out, err := w.git("status", "--porcelain")
	if err != nil {
		t.Fatal(err)
	}
	return strings.TrimSpace(string(out))
}

func TestLenses(t *testing.T) {
	w := testWorkshop(t)
	first := strings.TrimSpace(func() string { o, _ := w.git("rev-parse", "HEAD"); return string(o) }())

	code, got := call(t, w, "/api/lenses", map[string]any{"action": "create", "name": "Where lenses live", "intro": "Heading there.\n"}, true)
	eq(t, code, 200)
	eq(t, got, map[string]any{"file": "drafts/lenses/where-lenses-live.md", "slug": "where-lenses-live"})
	file := "drafts/lenses/where-lenses-live.md"
	eq(t, tree(t, w.Dir)[file], "---\nrepository: "+first[:7]+"\n---\n\n# Where lenses live\n\nHeading there.\n")
	code, got = call(t, w, "/api/lenses", map[string]any{"action": "create", "name": "where lenses live!", "intro": ""}, true)
	eq(t, code, 409)
	eq(t, got["file"], any(file))

	code, got = call(t, w, "/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"file": file}, "planName": "chiffon", "entry": map[string]any{"kind": "Decision", "title": "Lenses live in drafts/lenses/"}}, true)
	eq(t, code, 200, got)
	ref := "plans/2026-12-13-chiffon.md › Lenses live in `drafts/lenses/`"
	eq(t, got, map[string]any{"file": file, "added": true, "reference": ref})
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"file": file}, "plan": "plans/2026-12-13-chiffon.md", "entry": map[string]any{"kind": "Decision", "title": "Lenses live in drafts/lenses/"}}, true)
	eq(t, got["added"], any(false))
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"file": file}, "reference": "README.md"}, true)
	eq(t, got["added"], any(true))
	s, _ := w.ReadSettings()
	eq(t, s.LastLens, file)

	// A new lens by name, from an append, with the first commit the page gave.
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"name": "Other"}, "plan": "plans/2026-12-13-chiffon.md", "firstCommit": ""}, true)
	eq(t, got["file"], any("drafts/lenses/other.md"))
	eq(t, tree(t, w.Dir)["drafts/lenses/other.md"], "# Other\n\n- `plans/2026-12-13-chiffon.md`\n")
	code, _ = call(t, w, "/api/lenses", map[string]any{"action": "append", "lens": map[string]any{"name": "Other"}, "planName": "nothing"}, true)
	eq(t, code, 409)

	// Read, then save: refused with how it reads now when it moved.
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "read", "file": file}, true)
	text := got["text"].(string)
	eq(t, got["sha256"], any(SHA256Hex(text)))
	code, got = call(t, w, "/api/lenses", map[string]any{"action": "save", "file": file, "text": "x", "sha256": "old"}, true)
	eq(t, code, 409)
	eq(t, got["current"], any(text))
	code, _ = call(t, w, "/api/lenses", map[string]any{"action": "save", "file": file, "text": text + "Closing.", "sha256": SHA256Hex(text)}, true)
	eq(t, code, 200)
	eq(t, tree(t, w.Dir)[file], text+"Closing.\n")

	// The focus: a relative link, read back, cleared.
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "focus", "file": file}, true)
	eq(t, got["file"], any(file))
	eq(t, tree(t, w.Dir)[focusFile], "-> where-lenses-live.md")
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "focus"}, true)
	eq(t, got["file"], any(file))
	code, _ = call(t, w, "/api/lenses", map[string]any{"action": "focus", "file": "drafts/lenses/missing.md"}, true)
	eq(t, code, 404)
	code, _ = call(t, w, "/api/lenses", map[string]any{"action": "focus", "file": focusFile}, true)
	eq(t, code, 400)
	eq(t, tree(t, w.Dir)[focusFile], "-> where-lenses-live.md", "a refused focus leaves it as it was")

	// Notes beside a lens, by place, and listed back with where they show.
	lensSHA := SHA256Hex(tree(t, w.Dir)[file])
	target := map[string]any{"kind": "lens", "file": file, "sha256": lensSHA}
	code, got = call(t, w, "/api/notes", map[string]any{"target": target, "action": "lens-note", "place": map[string]any{"kind": "item", "reference": ref, "nth": 0}, "text": "why?"}, true)
	eq(t, code, 200, got)
	code, _ = call(t, w, "/api/notes", map[string]any{"target": target, "action": "lens-note", "place": map[string]any{"kind": "paragraph", "section": "intro", "index": 0, "starts": "Something else"}, "text": "x"}, true)
	eq(t, code, 409)
	code, _ = call(t, w, "/api/notes", map[string]any{"target": target, "action": "lens-add", "label": "", "text": DropLensAsk}, true)
	eq(t, code, 200)
	code, _ = call(t, w, "/api/notes", map[string]any{"target": map[string]any{"kind": "lens", "file": file, "sha256": "old"}, "action": "lens-add", "label": "", "text": "x"}, true)
	eq(t, code, 409, "a stale lens takes no note")
	_, got = call(t, w, "/api/notes", map[string]any{"target": target, "action": "lens-list"}, true)
	notes := got["notes"].([]any)
	eq(t, len(notes), 2)
	eq(t, notes[0].(map[string]any)["place"], any("whole"))
	eq(t, notes[0].(map[string]any)["author"], any("Tester"))
	eq(t, notes[1].(map[string]any)["place"], any(map[string]any{"kind": "item", "reference": ref, "nth": float64(0)}))
	eq(t, tree(t, w.Dir)[file], text+"Closing.\n", "notes go beside the lens, never in it")

	_, got = call(t, w, "/api/lenses", map[string]any{"action": "waiting"}, true)
	eq(t, got["files"], any([]any{file}))
	_, got = call(t, w, "/api/lenses", map[string]any{"action": "list"}, true)
	eq(t, got["focus"], any(file))
	eq(t, got["me"], any("Tester"))
	var files []string
	for _, l := range got["lenses"].([]any) {
		m := l.(map[string]any)
		files = append(files, m["file"].(string))
		if m["file"] == file {
			eq(t, m["count"], any(float64(2)))
			eq(t, m["direction"], any("Heading there."))
			eq(t, m["waiting"], any(true))
			eq(t, m["dropAskedBy"], any("Tester"))
		}
	}
	sort.Strings(files)
	eq(t, files, []string{"drafts/lenses/other.md", file}, "the focus and notes aren't lenses")

	_, got = call(t, w, "/api/lenses", map[string]any{"action": "focus", "file": nil}, true)
	eq(t, got, map[string]any{"file": nil})
	if _, err := os.Lstat(filepath.Join(w.Dir, focusFile)); err == nil {
		t.Error("the focus wasn't cleared")
	}
	eq(t, len(gitStatus(t, w)), 0, "everything written is in drafts/")
}

func TestReference(t *testing.T) {
	w := testWorkshop(t)
	for _, c := range []struct {
		body map[string]any
		code int
		want string
	}{
		{map[string]any{"kind": "plan", "file": "plans/2026-12-13-chiffon.md", "entry": map[string]any{"kind": "Decision", "title": "Lenses live in drafts/lenses/"}}, 200, "plans/2026-12-13-chiffon.md › Lenses live in `drafts/lenses/`"},
		{map[string]any{"kind": "plan", "file": "plans/2026-12-13-chiffon.md"}, 200, "plans/2026-12-13-chiffon.md"},
		{map[string]any{"kind": "planName", "name": "chiffon"}, 200, "plans/2026-12-13-chiffon.md"},
		{map[string]any{"kind": "planName", "name": "chiffon", "asBuilt": true}, 200, "plans/2026-12-13-chiffon.as-built.md"},
		{map[string]any{"kind": "draft"}, 200, "drafts/plan.draft.md"},
		{map[string]any{"kind": "draft", "entry": map[string]any{"kind": "Decision", "title": "Notes go beside it"}}, 200, "drafts/plan.draft.md › Notes go beside it"},
		{map[string]any{"kind": "planName", "name": "nothing"}, 404, ""},
		{map[string]any{"kind": "plan", "file": "plans/2026-01-01-missing.md"}, 404, ""},
		{map[string]any{"kind": "plan", "file": "plans/2026-12-13-chiffon.md", "entry": map[string]any{"kind": "Guess", "title": "Nothing"}}, 409, ""},
	} {
		code, got := call(t, w, "/api/reference", c.body, true)
		eq(t, code, c.code, c.body, got)
		if c.want != "" {
			eq(t, got["reference"], any(c.want), c.body)
		}
	}
}
