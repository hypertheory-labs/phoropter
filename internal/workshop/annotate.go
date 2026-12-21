package workshop

// POST /api/notes, ported from phoropter-ui's server/annotate.ts: where the
// workshop writes notes (dimity). Only into the repository's drafts/, beside the
// draft or a lens, and never the draft, a lens or a plan. The token in Handler
// stands where the TS's same-origin check was.

import (
	"errors"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
)

// refused is a request the workshop won't carry out, with its status and any
// more to say in the reply.
type refused struct {
	msg    string
	status int
	extra  map[string]any
}

func (r *refused) Error() string { return r.msg }

func refuse(status int, msg string) *refused { return &refused{msg: msg, status: status} }

// answerRefused writes err: a refusal as its status, anything else as 500.
func answerRefused(rw http.ResponseWriter, err error) {
	var r *refused
	if errors.As(err, &r) {
		body := map[string]any{"error": r.msg}
		for k, v := range r.extra {
			body[k] = v
		}
		reply(rw, r.status, body)
		return
	}
	fail(rw, 500, err.Error())
}

// readIfThere is a file's text, or false when it isn't there.
func readIfThere(path string) (string, bool, error) {
	b, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	return string(b), true, nil
}

// notesTarget is what the notes are on: the draft, or a lens (cheesecloth). The
// hash is the file as the page read it.
type notesTarget struct {
	Kind   string `json:"kind"`
	File   string `json:"file"`
	SHA256 string `json:"sha256"`
}

type noteRef struct {
	Heading string `json:"heading"`
	Quote   string `json:"quote"`
}

type notesRequest struct {
	Target notesTarget `json:"target"`
	// comment, answer, read, delete, edit; on a lens (cheesecloth) lens-note,
	// lens-add and lens-list.
	Action string    `json:"action"`
	Entry  *EntryRef `json:"entry"`
	Text   string    `json:"text"`
	Prompt *struct {
		Kind string `json:"kind"`
		Text string `json:"text"`
	} `json:"prompt"`
	Answer Answer   `json:"answer"`
	Note   *noteRef `json:"note"`
	Place  *Place   `json:"place"`
	Label  string   `json:"label"`
}

// LensNote is a note beside a lens, with where it shows: its place, "whole"
// with no quote, "loose" when its quote is gone.
type LensNote struct {
	Heading string `json:"heading"`
	Quote   string `json:"quote"`
	Comment string `json:"comment"`
	Author  string `json:"author"`
	Place   any    `json:"place"`
}

type opened struct {
	source    Source
	notes     *NotesFile
	notesPath string
	title     string
	name      string
	text      string // the draft's or lens's text, for the annotates: line
	stale     bool   // a lens that isn't the version the page read
}

var lensFileRE = regexp.MustCompile(`^drafts/lenses/[^/]+\.md$`)

func (w *Workshop) openNotes(t notesTarget) (*opened, error) {
	switch t.Kind {
	case "draft":
		text, ok, err := readIfThere(filepath.Join(w.Dir, "drafts", "plan.draft.md"))
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, refuse(404, "There's no draft in drafts/ anymore.")
		}
		if SHA256Hex(text) != t.SHA256 {
			return nil, refuse(409, "The draft changed since you read it. Read it again, then write the note.")
		}
		notesPath := filepath.Join(w.Dir, "drafts", "plan.draft.notes.md")
		notes, _, err := readIfThere(notesPath)
		if err != nil {
			return nil, err
		}
		return &opened{source: ParseSource(text), notes: ParseNotes(notes), notesPath: notesPath,
			title: "plan.draft.md", name: "plan.draft.md", text: text}, nil
	case "lens":
		if !lensFileRE.MatchString(t.File) || strings.HasSuffix(t.File, ".notes.md") {
			return nil, refuse(400, "Notes go on a lens in drafts/lenses/, not "+t.File+".")
		}
		text, ok, err := readIfThere(filepath.Join(w.Dir, t.File))
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, refuse(404, t.File+" isn't there anymore.")
		}
		name := strings.TrimPrefix(t.File, "drafts/lenses/")
		notesPath := filepath.Join(w.Dir, strings.TrimSuffix(t.File, ".md")+".notes.md")
		notes, _, err := readIfThere(notesPath)
		if err != nil {
			return nil, err
		}
		return &opened{source: ParseSource(text), notes: ParseNotes(notes), notesPath: notesPath,
			title: name, name: name, text: text, stale: SHA256Hex(text) != t.SHA256}, nil
	}
	// A landed plan takes no notes: a lens says what matters about it (lisse).
	return nil, refuse(400, "Notes go on the draft or beside a lens.")
}

func (o *opened) save() error {
	if len(o.notes.Notes) == 0 {
		// No notes left: the file goes, and with it the draft's freeze.
		if err := os.Remove(o.notesPath); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
		return nil
	}
	o.notes.SetAnnotates(o.title, o.name, o.text, true)
	if err := os.MkdirAll(filepath.Dir(o.notesPath), 0o755); err != nil {
		return err
	}
	return writeInDrafts(o.notesPath, []byte(FormatNotes(o.notes)), 0o644)
}

func (o *opened) noteIndex(n *noteRef) (int, error) {
	i := -1
	if n != nil {
		i = o.notes.FindNote(n.Heading, n.Quote)
	}
	if i < 0 {
		return 0, refuse(409, "That note isn't in the notes file as the page showed it, or two notes look the same. Read the page again.")
	}
	return i, nil
}

var noteHeadingRE = regexp.MustCompile(`^(?:L(\d+)(?:-\d+)?\s*)?—\s*(.*)$`)

func (w *Workshop) handleNotes(rw http.ResponseWriter, r *http.Request) {
	var body notesRequest
	if err := readJSON(r, &body); err != nil {
		fail(rw, 400, err.Error())
		return
	}
	result, err := w.notes(body)
	if err != nil {
		answerRefused(rw, err)
		return
	}
	reply(rw, 200, result)
}

func (w *Workshop) notes(body notesRequest) (any, error) {
	o, err := w.openNotes(body.Target)
	if err != nil {
		return nil, err
	}
	stale := func() error {
		if o.stale {
			return refuse(409, "The lens changed since you read it. Read it again, then write the note.")
		}
		return nil
	}
	text := strings.TrimSpace(body.Text)
	switch body.Action {
	case "lens-list":
		notes := []LensNote{}
		for _, n := range o.notes.Notes {
			quote := QuoteOf(n)
			ln := LensNote{Heading: n.Heading, Quote: quote, Comment: CommentOf(n), Author: n.Heading}
			line := 0
			if m := noteHeadingRE.FindStringSubmatch(n.Heading); m != nil {
				ln.Author = m[2]
				line, _ = strconv.Atoi(m[1])
			}
			switch p := PlaceOf(o.text, quote, line); {
			case quote == "":
				ln.Place = "whole"
			case p == nil:
				ln.Place = "loose"
			default:
				ln.Place = p
			}
			notes = append(notes, ln)
		}
		return map[string]any{"notes": notes, "sha256": SHA256Hex(o.text)}, nil
	case "lens-note":
		if err := stale(); err != nil {
			return nil, err
		}
		if text == "" {
			return nil, refuse(400, "The note is empty.")
		}
		var q Quoted
		ok := false
		if body.Place != nil {
			q, ok = QuoteFor(o.text, *body.Place)
		}
		if !ok {
			return nil, refuse(409, "That isn't in the lens where the page showed it. Read the page again.")
		}
		o.notes.Quoted(o.source, q, w.Author(), text)
	case "lens-add":
		if err := stale(); err != nil {
			return nil, err
		}
		if text == "" {
			return nil, refuse(400, "The note is empty.")
		}
		if label := strings.TrimSpace(body.Label); label != "" {
			text = label + ": " + text
		}
		o.notes.Comment(o.source, nil, w.Author(), text)
	case "comment":
		var entry *Heading
		if body.Entry != nil {
			entry = FindEntry(o.source, body.Entry.Kind, body.Entry.Title)
			if entry == nil {
				return nil, refuse(409, `Couldn't find one "`+body.Entry.Kind+": "+body.Entry.Title+`" heading in the file.`)
			}
		}
		if text == "" {
			return nil, refuse(400, "The note is empty.")
		}
		o.notes.Comment(o.source, entry, w.Author(), text)
	case "answer":
		var p *Heading
		if body.Prompt != nil {
			p = FindPrompt(o.source, body.Prompt.Kind, body.Prompt.Text)
		}
		if p == nil {
			kind, said := "", ""
			if body.Prompt != nil {
				kind, said = body.Prompt.Kind, body.Prompt.Text
			}
			return nil, refuse(409, `Couldn't find the prompt "`+kind+": "+said+`" in the file.`)
		}
		lines, err := AnswerLines(p, body.Answer)
		if err != nil {
			return nil, refuse(400, err.Error())
		}
		o.notes.Answer(o.source, p, lines)
	case "read":
		i, err := o.noteIndex(body.Note)
		if err != nil {
			return nil, err
		}
		return map[string]string{"text": CommentOf(o.notes.Notes[i])}, nil
	case "edit":
		if text == "" {
			return nil, refuse(400, "The note is empty; remove it instead.")
		}
		i, err := o.noteIndex(body.Note)
		if err != nil {
			return nil, err
		}
		o.notes.EditNote(i, text)
	case "delete":
		i, err := o.noteIndex(body.Note)
		if err != nil {
			return nil, err
		}
		o.notes.Notes = append(o.notes.Notes[:i], o.notes.Notes[i+1:]...)
	default:
		return nil, refuse(400, "Not something notes do: "+body.Action)
	}
	if err := o.save(); err != nil {
		return nil, err
	}
	return map[string]bool{"ok": true}, nil
}
