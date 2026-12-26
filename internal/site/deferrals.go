package site

// Deferrals (barracan): a Decline that says what would bring it back, with
// an **Until:** line, is put off rather than refused. A later entry anchored
// at it takes it up (a Decision), lets it go (a Decline with no Until), or
// puts it off again (a Decline with its own Until), so each is a stream, as a
// guess is, and deferred/ lists them: still standing first.

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

var untilRE = regexp.MustCompile(`(?m)^\*\*Until:\*\*\s*(.+(?:\n[^\n*#].*)*)`)

// untilOf is a Decline's **Until:** line, the paragraph it opens, or "".
func untilOf(body string) string {
	if m := untilRE.FindStringSubmatch(body); m != nil {
		return strings.Join(strings.Fields(m[1]), " ")
	}
	return ""
}

func isDeferral(e *ResolvedEntry) bool { return e.Kind == "Decline" && e.Until != "" }

type DeferralEvent struct {
	Kind string // deferred, deferred again, taken up, let go
	Ref  EntryRef
}

type Deferral struct {
	First  EntryRef
	Events []DeferralEvent
	Until  string // the latest deferral's
}

// Standing: nothing has taken it up or let it go.
func (d *Deferral) Standing() bool {
	k := d.Events[len(d.Events)-1].Kind
	return k == "deferred" || k == "deferred again"
}

// State is what the stream's last event says, in a word or two.
func (d *Deferral) State() string {
	if d.Standing() {
		return "standing"
	}
	return d.Events[len(d.Events)-1].Kind
}

// Deferrals is every deferral's stream, standing ones first, then newest first.
func Deferrals(s *Site) []*Deferral {
	children := map[*ResolvedEntry][]EntryRef{}
	var firsts []EntryRef
	docs := func(p *Plan) []*Doc {
		out := []*Doc{&p.Doc}
		if p.AsBuilt != nil {
			out = append(out, p.AsBuilt)
		}
		return out
	}
	for _, p := range s.Plans {
		for _, d := range docs(p) {
			for _, e := range d.Entries {
				ref := EntryRef{Plan: p, Doc: d, Entry: e}
				atDeferral := false
				for _, ra := range e.Resolved {
					if ra.Entry != nil && ra.Entry.Entry != e {
						children[ra.Entry.Entry] = append(children[ra.Entry.Entry], ref)
						atDeferral = atDeferral || isDeferral(ra.Entry.Entry)
					}
				}
				if isDeferral(e) && !atDeferral {
					firsts = append(firsts, ref)
				}
			}
		}
	}
	var out []*Deferral
	for _, f := range firsts {
		d := &Deferral{First: f, Until: f.Entry.Until}
		d.Events = append(d.Events, DeferralEvent{Kind: "deferred", Ref: f})
		seen := map[*ResolvedEntry]bool{f.Entry: true}
		queue := []*ResolvedEntry{f.Entry}
		for len(queue) > 0 {
			e := queue[0]
			queue = queue[1:]
			for _, c := range children[e] {
				if seen[c.Entry] {
					continue
				}
				seen[c.Entry] = true
				switch {
				case c.Entry.Kind == "Decision":
					d.Events = append(d.Events, DeferralEvent{Kind: "taken up", Ref: c})
				case isDeferral(c.Entry):
					d.Events = append(d.Events, DeferralEvent{Kind: "deferred again", Ref: c})
					queue = append(queue, c.Entry)
				case c.Entry.Kind == "Decline":
					d.Events = append(d.Events, DeferralEvent{Kind: "let go", Ref: c})
				}
			}
		}
		sort.SliceStable(d.Events, func(i, j int) bool {
			return addedTime(d.Events[i].Ref.Plan) < addedTime(d.Events[j].Ref.Plan)
		})
		for _, ev := range d.Events {
			if ev.Kind == "deferred" || ev.Kind == "deferred again" {
				d.Until = ev.Ref.Entry.Until
			}
		}
		out = append(out, d)
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Standing() != out[j].Standing() {
			return out[i].Standing()
		}
		return addedTime(out[i].First.Plan) > addedTime(out[j].First.Plan)
	})
	return out
}

// StandingDeferrals: how many nothing has taken up or let go.
func StandingDeferrals(s *Site) int {
	n := 0
	for _, d := range Deferrals(s) {
		if d.Standing() {
			n++
		}
	}
	return n
}

func deferredPage(s *Site) Page {
	here := "deferred/"
	var items []string
	for _, d := range Deferrals(s) {
		f := d.First
		var events []string
		for _, ev := range d.Events {
			r := ev.Ref
			where := esc(r.Plan.Name)
			if r.Doc != &r.Plan.Doc {
				where += "’s as-built"
			}
			date := ""
			if r.Plan.Date != "" {
				date = fmt.Sprintf(` <time itemprop="date" datetime="%s">%s</time>`, r.Plan.Date, r.Plan.Date)
			}
			title := ""
			if r.Entry != f.Entry {
				title = fmt.Sprintf(`, as “%s”`, inline(r.Entry.Title))
			}
			events = append(events, fmt.Sprintf(`<li itemprop="event" itemscope><span itemprop="kind">%s</span> in <a itemprop="url" href="%s#%s"><span itemprop="plan">%s</span></a>%s%s</li>`,
				ev.Kind, Rel(here, r.Doc.Href), r.Entry.Slug, where, date, title))
		}
		items = append(items, fmt.Sprintf(`<li itemprop="deferralStream" itemscope><p><a itemprop="url" href="%s#%s"><span itemprop="title">%s</span></a> <span class="meta">in <span itemprop="plan">%s</span></span>: <strong itemprop="state">%s</strong></p>
<p class="until"><span class="label">until</span> <span itemprop="until">%s</span></p>
<ol class="events">%s</ol></li>`, Rel(here, f.Doc.Href), f.Entry.Slug, inline(f.Entry.Title), esc(f.Plan.Name), d.State(), inline(d.Until), strings.Join(events, "\n")))
	}
	return listPage(s, here, "Deferred", "Everything put off rather than refused: a Decline with an <strong>Until:</strong> line saying what would bring it back. Each is a stream: deferred, and then taken up (a later Decision anchored at it), let go (a later Decline), or put off again (a later Decline with its own Until). Still standing first.", items, "Nothing here is put off: no Decline says what would bring it back.")
}
