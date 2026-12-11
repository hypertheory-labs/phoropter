package site

import "sort"

// A guess's stream (moire): the guess, every later guess anchored at it
// (through chains), and every answer to any of them, in the order their plans
// were added. The first guess is the stream's identity, since plans never
// change; lisle already passes each answer back to it.

type StreamEvent struct {
	Kind  string     // guessed, restated, or answered
	Ref   EntryRef   // the guess, or the answer in its as-built
	Joins []EntryRef // for a restatement anchored at guesses in other streams: their first guesses
}

type Stream struct {
	First   EntryRef
	Events  []StreamEvent
	Verdict string // the latest answer's, or "" when nothing has answered it
}

// restates is the earlier guesses a guess is anchored at.
func restates(e *ResolvedEntry) []EntryRef {
	var out []EntryRef
	for _, ra := range e.Resolved {
		if ra.Entry != nil && ra.Entry.Entry.Kind == "Guess" && ra.Entry.Doc == &ra.Entry.Plan.Doc {
			out = append(out, *ra.Entry)
		}
	}
	return out
}

// Streams is every guess's stream, newest first guess first.
func Streams(s *Site) []*Stream {
	children := map[*ResolvedEntry][]EntryRef{}
	var firsts []EntryRef
	for _, p := range s.Plans {
		for _, e := range p.Doc.Entries {
			if e.Kind != "Guess" {
				continue
			}
			ref := EntryRef{Plan: p, Doc: &p.Doc, Entry: e}
			parents := restates(e)
			if len(parents) == 0 {
				firsts = append(firsts, ref)
			}
			for _, q := range parents {
				children[q.Entry] = append(children[q.Entry], ref)
			}
		}
	}
	// firstOf is each guess's first guesses, for naming what a restatement joins.
	var firstOf func(e *ResolvedEntry, seen map[*ResolvedEntry]bool) []EntryRef
	byEntry := map[*ResolvedEntry]EntryRef{}
	for _, f := range firsts {
		byEntry[f.Entry] = f
	}
	firstOf = func(e *ResolvedEntry, seen map[*ResolvedEntry]bool) []EntryRef {
		if seen[e] {
			return nil
		}
		seen[e] = true
		if f, ok := byEntry[e]; ok {
			return []EntryRef{f}
		}
		var out []EntryRef
		for _, q := range restates(e) {
			out = append(out, firstOf(q.Entry, seen)...)
		}
		return out
	}

	// Newest plan first, and a plan's guesses in the order it gives them.
	planIndex := map[*Plan]int{}
	for i, p := range s.Plans {
		planIndex[p] = i
	}
	sort.SliceStable(firsts, func(i, j int) bool { return planIndex[firsts[i].Plan] > planIndex[firsts[j].Plan] })
	var streams []*Stream
	for _, f := range firsts {
		st := &Stream{First: f}
		st.Events = append(st.Events, StreamEvent{Kind: "guessed", Ref: f})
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
				queue = append(queue, c.Entry)
				ev := StreamEvent{Kind: "restated", Ref: c}
				for _, other := range firstOf(c.Entry, map[*ResolvedEntry]bool{}) {
					if other.Entry != f.Entry {
						ev.Joins = append(ev.Joins, other)
					}
				}
				st.Events = append(st.Events, ev)
			}
		}
		for _, a := range f.Entry.AnsweredBy {
			st.Events = append(st.Events, StreamEvent{Kind: "answered", Ref: a})
		}
		// An answer comes after its own plan's guess; otherwise plans in the
		// order they were added.
		rank := map[string]int{"guessed": 0, "restated": 0, "answered": 1}
		sort.SliceStable(st.Events, func(i, j int) bool {
			ti, tj := addedTime(st.Events[i].Ref.Plan), addedTime(st.Events[j].Ref.Plan)
			if ti != tj {
				return ti < tj
			}
			return rank[st.Events[i].Kind] < rank[st.Events[j].Kind]
		})
		if n := len(f.Entry.AnsweredBy); n > 0 {
			st.Verdict = f.Entry.AnsweredBy[n-1].Entry.Verdict
		}
		streams = append(streams, st)
	}
	return streams
}
