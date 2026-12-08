package site

import (
	"strings"
	"testing"
)

// crepe: a heading path names a heading by its last part, and some of its
// ancestors, in order, by the parts before; formatting and outer spaces don't
// count, case does.
func TestHeadingSection(t *testing.T) {
	md := strings.Join([]string{
		"# Working with plans", // 1
		"",
		"## 1. Write the plan", // 3
		"",
		"### Anchors", // 5
		"text",
		"",
		"## Drafts (optional)", // 8
		"",
		"```markdown", // 10
		"## Not a heading",
		"```",
		"### *Notes*  on a landed plan  ", // 13
		"more",
		"### `<program> --describe`", // 15
		"## Drafts (optional) ##",    // 16
		"",
	}, "\n")
	cases := []struct {
		path       string
		start, end int
		matches    int
	}{
		{"Working with plans › 1. Write the plan › Anchors", 5, 6, 1},
		{"1. Write the plan › Anchors", 5, 6, 1},
		{"Anchors", 5, 6, 1},
		{"Working with plans › Anchors", 5, 6, 1},
		{"Drafts (optional) › Notes on a landed plan", 13, 14, 1},
		{"*Notes*  on a landed plan", 13, 14, 1},
		{"Drafts (optional) › `<program> --describe`", 15, 15, 1},
		{"<program> --describe", 15, 15, 1},
		{"Drafts (optional)", 8, 15, 2},
		{"Not a heading", 0, 0, 0},
		{"anchors", 0, 0, 0},
		{"Anchors › 1. Write the plan", 0, 0, 0},
		{"Drafts (optional) › Anchors", 0, 0, 0},
	}
	for _, c := range cases {
		sec, ok, _ := FindSection("guide.md", md, strings.Split(c.path, " › "))
		if !ok || sec.Start != c.start || sec.End != c.end || sec.Matches != c.matches {
			t.Errorf("%q: %+v, want %d–%d, %d matches", c.path, sec, c.start, c.end, c.matches)
		}
	}
}

func TestKeySection(t *testing.T) {
	js := `{
  "name": "x",
  "scripts": {
    "build": "go build",
    "test": "go test"
  },
  "list": [{"name": "inner"}],
  "version": "1.0.0"
}`
	cases := []struct {
		path       string
		start, end int
		matches    int
	}{
		{"version", 8, 8, 1},
		{"scripts", 3, 6, 1},
		{"scripts › test", 5, 5, 1},
		{"name", 2, 2, 1},
		{"test", 0, 0, 0},
		{"scripts › nope", 0, 0, 0},
	}
	for _, c := range cases {
		sec, ok, _ := FindSection("package.json", js, strings.Split(c.path, " › "))
		if !ok || sec.Start != c.start || sec.End != c.end || sec.Matches != c.matches {
			t.Errorf("%q: %+v, want %d–%d, %d matches", c.path, sec, c.start, c.end, c.matches)
		}
	}
	if _, ok, why := FindSection("main.go", "package main", []string{"main"}); ok || why == "" {
		t.Error("a path in a Go file was read")
	}
}
