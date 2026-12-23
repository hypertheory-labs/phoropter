package site

import (
	"fmt"
	"io"
	"sort"
	"sync"
	"time"
)

// Timings is where a build's time went (lustring): a total and a count for each
// stage and kind of git process. Nil, as it is unless `build --timings` asked,
// records nothing.
type Timings struct {
	mu    sync.Mutex
	total map[string]time.Duration
	count map[string]int
}

var timings *Timings

// TimeBuilds starts recording, for the rest of the process.
func TimeBuilds() *Timings {
	timings = &Timings{total: map[string]time.Duration{}, count: map[string]int{}}
	return timings
}

// timed starts a timer for what; the func it returns stops it.
func timed(what string) func() {
	t := timings
	if t == nil {
		return func() {}
	}
	began := time.Now()
	return func() {
		took := time.Since(began)
		t.mu.Lock()
		t.total[what] += took
		t.count[what]++
		t.mu.Unlock()
	}
}

// Print writes the table, longest first.
func (t *Timings) Print(w io.Writer) {
	t.mu.Lock()
	defer t.mu.Unlock()
	keys := make([]string, 0, len(t.total))
	for k := range t.total {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool { return t.total[keys[i]] > t.total[keys[j]] })
	width := 0
	for _, k := range keys {
		width = max(width, len(k))
	}
	fmt.Fprintln(w, "Where the time went, longest first. A stage's time includes what runs inside it, so lines overlap.")
	for _, k := range keys {
		fmt.Fprintf(w, "  %-*s %8.2fs %7d×\n", width, k, t.total[k].Seconds(), t.count[k])
	}
}
