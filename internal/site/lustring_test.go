package site

import (
	"bytes"
	"strings"
	"testing"
)

// lustring: off, a timer records nothing; on, the table names each stage with
// its time and count, longest first.
func TestTimings(t *testing.T) {
	timings = nil
	timed("off")()
	if timings != nil {
		t.Fatal("a timer with timings off started recording")
	}

	tm := TimeBuilds()
	defer func() { timings = nil }()
	for i := 0; i < 3; i++ {
		timed("short")()
	}
	stop := timed("a longer stage")
	for i := 0; i < 1e6; i++ {
		_ = i * i
	}
	timed("short")()
	stop()

	var out bytes.Buffer
	tm.Print(&out)
	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	if len(lines) != 3 {
		t.Fatalf("want a heading and two stages, got:\n%s", out.String())
	}
	if !strings.Contains(lines[1], "a longer stage") || !strings.HasSuffix(lines[1], "1×") {
		t.Errorf("the longest stage first, run once: %q", lines[1])
	}
	if !strings.Contains(lines[2], "short") || !strings.HasSuffix(lines[2], "4×") {
		t.Errorf("the short stage second, run four times: %q", lines[2])
	}
}

func TestSubcommand(t *testing.T) {
	for args, want := range map[string]string{"log --reverse": "log", "-c core.quotepath=off log -M": "log", "": ""} {
		if got := subcommand(strings.Fields(args)); got != want {
			t.Errorf("subcommand(%q) = %q, want %q", args, got, want)
		}
	}
}
