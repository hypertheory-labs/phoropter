package workshop

// POST /api/reference (flannel), ported from phoropter-ui's server/reference.ts:
// what "copy for Claude" copies for a plan, an as-built or the draft, with an
// entry's title as written in the markdown, not as the page shows it. Reads only.

import (
	"net/http"
	"os"
	"path/filepath"
)

type referenceRequest struct {
	Kind string `json:"kind"` // plan, planName (from a page that knows only the name: lampas), draft
	File string `json:"file"`
	Name string `json:"name"`
	// For planName: the plan's as-built rather than the plan.
	AsBuilt bool      `json:"asBuilt"`
	Entry   *EntryRef `json:"entry"`
}

const draftFile = "drafts/plan.draft.md"

func (w *Workshop) handleReference(rw http.ResponseWriter, r *http.Request) {
	var body referenceRequest
	if err := readJSON(r, &body); err != nil {
		fail(rw, 400, err.Error())
		return
	}
	var file string
	switch body.Kind {
	case "draft":
		file = draftFile
	case "plan":
		file = body.File
	case "planName":
		suffix := "-" + body.Name + ".md"
		if body.AsBuilt {
			suffix = "-" + body.Name + ".as-built.md"
		}
		found := w.plansNamed(suffix, nil)
		if len(found) != 1 {
			fail(rw, 404, moreOrNo(len(found))+" plan named "+body.Name+".")
			return
		}
		file = found[0]
	default:
		fail(rw, 400, "Not something to refer to: "+body.Kind)
		return
	}
	if body.Kind != "draft" && !planFileRE.MatchString(file) {
		fail(rw, 400, "Not a plan: "+file)
		return
	}
	b, err := os.ReadFile(filepath.Join(w.Dir, file))
	if err != nil {
		fail(rw, 404, "No "+file+" here.")
		return
	}
	text := string(b)
	if body.Kind == "draft" {
		if body.Entry == nil {
			reply(rw, 200, map[string]string{"reference": draftFile})
			return
		}
		h := FindEntry(ParseSource(text), body.Entry.Kind, body.Entry.Title)
		if h == nil {
			fail(rw, 409, `Couldn't find one "`+body.Entry.Kind+": "+body.Entry.Title+`" heading in the draft.`)
			return
		}
		reply(rw, 200, map[string]string{"reference": draftFile + " › " + h.Text})
		return
	}
	ref, err := Reference(file, text, body.Entry)
	if err != nil {
		fail(rw, 409, err.Error())
		return
	}
	reply(rw, 200, map[string]string{"reference": ref})
}
