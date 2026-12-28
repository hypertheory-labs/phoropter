package reader

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
)

const index = `<!doctype html>
<html lang="en">
  <head>
    <title>phoropter workshop</title>
    <script type="module" crossorigin src="./assets/index-x.js"></script>
    <link rel="stylesheet" crossorigin href="./assets/index-x.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`

// aerophane: each reader page says, relative to itself and with no <base>, where its assets are and
// which record page it draws, so a tool that reads it as text reaches the record.
func TestAReaderPageNamesItsRecordPageRelativeToItself(t *testing.T) {
	page := Shell(index, "phoropter", Page{Path: "published/guide/", Record: "published/guide/", Title: "Working with plans"})
	for _, want := range []string{
		`<meta name="phoropter-reader" content="../../">`,
		`<link rel="canonical" href="../../../published/guide/">`,
		`src="../../assets/index-x.js"`,
		`href="../../assets/index-x.css"`,
		`<title>Working with plans · phoropter</title>`,
		`<div id="root"><p>This is <a href="../../../published/guide/">Working with plans</a> (<code>published/guide/</code>)`,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("the page lacks %s:\n%s", want, page)
		}
	}
	if strings.Contains(page, "<base") {
		t.Errorf("a reader page has a <base>, which a tool reading it as text may not honour")
	}
	home := Shell(index, "phoropter", Page{Path: "", Record: "docs/index/", Title: "Phoropter"})
	for _, want := range []string{`content="./"`, `<link rel="canonical" href="../docs/index/">`, `src="./assets/index-x.js"`} {
		if !strings.Contains(home, want) {
			t.Errorf("the home lacks %s", want)
		}
	}
}

func TestWritePutsTheClientAndEachPageUnderS(t *testing.T) {
	dist := fstest.MapFS{"index.html": {Data: []byte(index)}, "assets/index-x.js": {Data: []byte("js")}}
	out := t.TempDir()
	if err := Write(out, dist, []byte("credits"), "r", []Page{{"", "docs/", "Docs"}, {"docs/a/", "docs/a/", "A"}}); err != nil {
		t.Fatal(err)
	}
	for _, f := range []string{"s/index.html", "s/docs/a/index.html", "s/assets/index-x.js", "s/credits"} {
		if _, err := os.Stat(filepath.Join(out, f)); err != nil {
			t.Errorf("no %s: %v", f, err)
		}
	}
}
