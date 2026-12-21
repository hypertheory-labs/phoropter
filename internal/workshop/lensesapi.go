package workshop

// POST /api/lenses (chiffon), ported from phoropter-ui's server/lensesApi.ts:
// append to a lens, or read and save one whole, list them, and point the focus.
// Only into drafts/lenses/.

import (
	"encoding/json"
	"errors"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

var jsonMarshal = json.Marshal

type lensRequest struct {
	Action string `json:"action"`
	// append: an existing lens's file, or a new lens's name.
	Lens *struct {
		File *string `json:"file"`
		Name string  `json:"name"`
	} `json:"lens"`
	// The plan's file, or (from a list that gives only names) its name (corduroy);
	// or a view's file or a file in the repository, as written (matelasse).
	Plan        string    `json:"plan"`
	PlanName    string    `json:"planName"`
	Reference   *string   `json:"reference"`
	Entry       *EntryRef `json:"entry"`
	FirstCommit *string   `json:"firstCommit"`
	// create
	Name  string `json:"name"`
	Intro string `json:"intro"`
	// focus (absent reads it, null clears it), read, save
	File   json.RawMessage `json:"file"`
	Text   string          `json:"text"`
	SHA256 string          `json:"sha256"`
}

// LensSummary is a lens as the library lists it.
type LensSummary struct {
	File      string `json:"file"`
	Title     string `json:"title"`
	Direction string `json:"direction"` // the intro's first paragraph: where the lens is heading
	Count     int    `json:"count"`
	Modified  int64  `json:"modified"` // ms, for ordering by last touched
	Waiting   bool   `json:"waiting"`
	// Who asked, in a whole-lens note, for it to be dropped (fustian).
	DropAskedBy *string `json:"dropAskedBy,omitempty"`
}

const focusFile = "drafts/lenses/focus.md"

var planFileRE = regexp.MustCompile(`^plans/[^/]+\.md$`)

// dropAsker is who asked for a lens to be dropped, from its notes beside it.
func dropAsker(notesText string) *string {
	for _, n := range ParseNotes(notesText).Notes {
		if QuoteOf(n) != "" || !strings.HasPrefix(CommentOf(n), DropLensAsk) {
			continue
		}
		who := n.Heading
		if m := noteHeadingRE.FindStringSubmatch(n.Heading); m != nil {
			who = m[2]
		}
		return &who
	}
	return nil
}

// firstCommit is the repository's first commit, which a new lens names so it
// can travel.
func (w *Workshop) firstCommit() string {
	out, err := w.git("rev-list", "--max-parents=0", "HEAD")
	if err != nil {
		return ""
	}
	lines := strings.Split(strings.TrimSpace(string(out)), "\n")
	return lines[len(lines)-1]
}

func (w *Workshop) lensesDir() string { return filepath.Join(w.Dir, "drafts", "lenses") }

func (w *Workshop) listLenses() ([]LensSummary, error) {
	entries, err := os.ReadDir(w.lensesDir())
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	names := map[string]bool{}
	for _, e := range entries {
		if e.Type().IsRegular() || e.Type()&fs.ModeSymlink != 0 {
			names[e.Name()] = true
		}
	}
	out := []LensSummary{}
	for _, e := range entries {
		name := e.Name()
		file := "drafts/lenses/" + name
		// The focus is a link to a lens, and a lens's notes aren't a lens.
		if !names[name] || file == focusFile || strings.HasSuffix(name, ".notes.md") || !lensFileRE.MatchString(file) {
			continue
		}
		path := filepath.Join(w.Dir, file)
		stat, err := os.Lstat(path)
		if err != nil {
			return nil, err
		}
		if !stat.Mode().IsRegular() {
			continue
		}
		b, err := os.ReadFile(path)
		if err != nil {
			return nil, err
		}
		lens := ParseLens(string(b))
		notesName := strings.TrimSuffix(name, ".md") + ".notes.md"
		s := LensSummary{File: file, Title: lens.Title, Count: len(lens.Items), Modified: stat.ModTime().UnixMilli(), Waiting: names[notesName]}
		if s.Title == "" {
			s.Title = strings.TrimSuffix(name, ".md")
		}
		if len(lens.Intro) > 0 {
			s.Direction = lens.Intro[0]
		}
		if s.Waiting {
			notes, _, err := readIfThere(filepath.Join(w.lensesDir(), notesName))
			if err != nil {
				return nil, err
			}
			s.DropAskedBy = dropAsker(notes)
		}
		out = append(out, s)
	}
	sort.SliceStable(out, func(a, b int) bool { return out[a].Modified > out[b].Modified })
	return out, nil
}

// plainReference is a reference to something that isn't a plan: a view, or a
// file here. Never into drafts/ or .git/.
func (w *Workshop) plainReference(ref string) (string, error) {
	ok := SafePath(ref) && !strings.HasPrefix(ref, "drafts/") && !strings.HasPrefix(ref, ".git/")
	if ok {
		st, err := os.Stat(filepath.Join(w.Dir, ref))
		ok = err == nil && st.Mode().IsRegular()
	}
	if !ok {
		return "", refuse(400, "Nothing to refer to at "+ref+".")
	}
	return ref, nil
}

func checkLensFile(file string) error {
	if !lensFileRE.MatchString(file) || strings.Contains(file, "..") {
		return refuse(400, "A lens lives in drafts/lenses/, not "+file+".")
	}
	// A lens's notes and the focus link aren't lenses: saving one whole would
	// overwrite the notes, or write through the link (serge).
	if strings.HasSuffix(file, ".notes.md") || file == focusFile {
		return refuse(400, file+" isn't a lens: name the lens's own file.")
	}
	return nil
}

// plansNamed are the plans whose file ends with suffix.
func (w *Workshop) plansNamed(suffix string, skip func(string) bool) []string {
	entries, _ := os.ReadDir(filepath.Join(w.Dir, "plans"))
	var found []string
	for _, e := range entries {
		if strings.HasSuffix(e.Name(), suffix) && (skip == nil || !skip(e.Name())) {
			found = append(found, "plans/"+e.Name())
		}
	}
	return found
}

// planByName is a plan's file from its name, when exactly one plan has it
// (corduroy).
func (w *Workshop) planByName(name string) (string, error) {
	found := w.plansNamed("-"+name+".md", func(n string) bool { return strings.HasSuffix(n, ".as-built.md") })
	if len(found) != 1 {
		return "", refuse(409, moreOrNo(len(found))+" plan is named "+name+".")
	}
	return found[0], nil
}

func moreOrNo(n int) string {
	if n > 0 {
		return "More than one"
	}
	return "No"
}

// currentFocus is the lens drafts/lenses/focus.md links to, or nil.
func (w *Workshop) currentFocus() *string {
	target, err := os.Readlink(filepath.Join(w.Dir, focusFile))
	if err != nil {
		return nil
	}
	f := "drafts/lenses/" + target
	return &f
}

// setFocus (corduroy): drafts/lenses/focus.md, a symlink to one lens, "like
// @latest". With a lens's file, points it there; with nil, clears it.
func (w *Workshop) setFocus(file *string) (map[string]*string, error) {
	link := filepath.Join(w.Dir, focusFile)
	// Check first, so a refused request leaves the focus as it was.
	if file != nil {
		if err := checkLensFile(*file); err != nil {
			return nil, err
		}
		if *file == focusFile {
			return nil, refuse(400, "The focus can't point at itself.")
		}
		if _, ok, err := readIfThere(filepath.Join(w.Dir, *file)); err != nil {
			return nil, err
		} else if !ok {
			return nil, refuse(404, *file+" isn't there.")
		}
	}
	if err := os.Remove(link); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	if file == nil {
		return map[string]*string{"file": nil}, nil
	}
	// Relative, so it still points right if the repository moves.
	if err := os.Symlink(strings.TrimPrefix(*file, "drafts/lenses/"), link); err != nil {
		return nil, refuse(500, "Couldn't make the focus link ("+err.Error()+"). On Windows that needs Developer Mode or an administrator. The line for the chat still says it.")
	}
	return map[string]*string{"file": w.currentFocus()}, nil
}

func (w *Workshop) handleLenses(rw http.ResponseWriter, r *http.Request) {
	var body lensRequest
	if err := readJSON(r, &body); err != nil {
		fail(rw, 400, err.Error())
		return
	}
	result, err := w.lenses(body)
	if err != nil {
		answerRefused(rw, err)
		return
	}
	reply(rw, 200, result)
}

// rawFile is the request's file: absent, null, or a string.
func rawFile(raw json.RawMessage) (file *string, absent bool) {
	if len(raw) == 0 {
		return nil, true
	}
	var s *string
	if json.Unmarshal(raw, &s) != nil {
		empty := ""
		return &empty, false // not a string: refused as a path
	}
	return s, false
}

func (w *Workshop) saveLastLens(file string) error {
	s, err := w.ReadSettings()
	if err != nil {
		return err
	}
	s.LastLens = file
	return w.WriteSettings(s)
}

func (w *Workshop) lenses(body lensRequest) (any, error) {
	switch body.Action {
	case "focus":
		file, absent := rawFile(body.File)
		if absent {
			return map[string]*string{"file": w.currentFocus()}, nil
		}
		return w.setFocus(file)

	case "waiting":
		// Which lenses have notes waiting beside them (cheesecloth).
		entries, err := os.ReadDir(w.lensesDir())
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return nil, err
		}
		files := []string{}
		for _, e := range entries {
			if strings.HasSuffix(e.Name(), ".notes.md") {
				files = append(files, "drafts/lenses/"+strings.TrimSuffix(e.Name(), ".notes.md")+".md")
			}
		}
		return map[string][]string{"files": files}, nil

	case "list":
		// Every lens, read from drafts/lenses/ (matelasse). `me`: who the person
		// at the workshop signs as, so a drop they asked for can leave their library.
		lenses, err := w.listLenses()
		if err != nil {
			return nil, err
		}
		return map[string]any{"lenses": lenses, "focus": w.currentFocus(), "me": w.Author()}, nil

	case "append":
		var ref string
		if body.Reference != nil && body.Plan == "" && body.PlanName == "" {
			var err error
			if ref, err = w.plainReference(*body.Reference); err != nil {
				return nil, err
			}
		} else {
			plan := body.Plan
			if plan == "" && body.PlanName != "" {
				var err error
				if plan, err = w.planByName(body.PlanName); err != nil {
					return nil, err
				}
			}
			if plan == "" || !planFileRE.MatchString(plan) {
				return nil, refuse(400, "Lenses hold plans in plans/, not "+plan+".")
			}
			planText, ok, err := readIfThere(filepath.Join(w.Dir, plan))
			if err != nil {
				return nil, err
			}
			if !ok {
				return nil, refuse(404, "No "+plan+" here.")
			}
			if ref, err = Reference(plan, planText, body.Entry); err != nil {
				return nil, refuse(409, err.Error())
			}
		}
		if body.Lens == nil {
			return nil, refuse(400, "Which lens? Give its file or a new one's name.")
		}
		var file, text string
		if body.Lens.File != nil {
			file = *body.Lens.File
			if err := checkLensFile(file); err != nil {
				return nil, err
			}
			t, ok, err := readIfThere(filepath.Join(w.Dir, file))
			if err != nil {
				return nil, err
			}
			if !ok {
				return nil, refuse(404, file+" isn't there anymore.")
			}
			text = t
		} else {
			slug := LensSlug(body.Lens.Name)
			if slug == "" {
				return nil, refuse(400, "A lens needs a name with a letter or a number in it.")
			}
			file = "drafts/lenses/" + slug + ".md"
			t, ok, err := readIfThere(filepath.Join(w.Dir, file))
			if err != nil {
				return nil, err
			}
			if !ok {
				t = NewLens(body.Lens.Name, w.firstCommitOr(body.FirstCommit))
			}
			text = t
		}
		next, added := AppendTo(text, ref)
		if added {
			if err := os.MkdirAll(w.lensesDir(), 0o755); err != nil {
				return nil, err
			}
			if err := writeInDrafts(filepath.Join(w.Dir, file), []byte(next), 0o644); err != nil {
				return nil, err
			}
		}
		if err := w.saveLastLens(file); err != nil {
			return nil, err
		}
		return map[string]any{"file": file, "added": added, "reference": ref}, nil

	case "create":
		slug := LensSlug(body.Name)
		if slug == "" {
			return nil, refuse(400, "A lens needs a name with a letter or a number in it.")
		}
		file := "drafts/lenses/" + slug + ".md"
		if _, there, err := readIfThere(filepath.Join(w.Dir, file)); err != nil {
			return nil, err
		} else if there {
			return nil, &refused{msg: "There's already a lens at " + file + ".", status: 409, extra: map[string]any{"file": file}}
		}
		text := NewLens(body.Name, w.firstCommitOr(body.FirstCommit))
		if intro := strings.TrimSpace(body.Intro); intro != "" {
			text += intro + "\n"
		}
		if err := os.MkdirAll(w.lensesDir(), 0o755); err != nil {
			return nil, err
		}
		if err := writeInDrafts(filepath.Join(w.Dir, file), []byte(text), 0o644); err != nil {
			return nil, err
		}
		if err := w.saveLastLens(file); err != nil {
			return nil, err
		}
		return map[string]string{"file": file, "slug": slug}, nil

	case "read", "save":
		f, _ := rawFile(body.File)
		file := ""
		if f != nil {
			file = *f
		}
		if err := checkLensFile(file); err != nil {
			return nil, err
		}
		current, ok, err := readIfThere(filepath.Join(w.Dir, file))
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, refuse(404, file+" isn't there.")
		}
		if body.Action == "read" {
			return map[string]string{"text": current, "sha256": SHA256Hex(current)}, nil
		}
		if SHA256Hex(current) != body.SHA256 {
			return nil, &refused{msg: "The lens changed since you opened it. Here's how it reads now.", status: 409, extra: map[string]any{"current": current}}
		}
		text := body.Text
		if !strings.HasSuffix(text, "\n") {
			text += "\n"
		}
		if err := writeInDrafts(filepath.Join(w.Dir, file), []byte(text), 0o644); err != nil {
			return nil, err
		}
		return map[string]bool{"ok": true}, nil
	}
	return nil, refuse(400, "Not something lenses do: "+body.Action)
}

// firstCommitOr is the page's first commit when it sent one, else the
// repository's.
func (w *Workshop) firstCommitOr(given *string) string {
	if given != nil {
		return *given
	}
	return w.firstCommit()
}
