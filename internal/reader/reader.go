// Package reader writes the docs' reader into a built site (aerophane): the workshop's client,
// reading only, at s/. It's neither the record nor the workshop: the record's pages never link it,
// and it carries no token, so the client calls none of the workshop's endpoints.
//
// Every address the reader draws is a page of its own, so a static host with no fallback serves it,
// and each says before any script which record page it draws, with rel="canonical" and a plain
// link: an agent handed a reader link, or anyone without scripts, follows it to the record.
package reader

import (
	"fmt"
	"html"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

// Page is an address of the reader under s/ ("" for its home), the record page it draws, and that
// page's title.
type Page struct{ Path, Record, Title string }

// Dir is where the reader goes in a built site.
const Dir = "s"

// Write copies the client into out/s/, its credits beside it, and writes a page for each address.
func Write(out string, dist fs.FS, credits []byte, repoName string, pages []Page) error {
	index, err := fs.ReadFile(dist, "index.html")
	if err != nil {
		return fmt.Errorf("this binary was built without the workshop's client (ui/dist), so there's no reader")
	}
	root := filepath.Join(out, Dir)
	err = fs.WalkDir(dist, ".", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || p == "index.html" {
			return err
		}
		b, err := fs.ReadFile(dist, p)
		if err != nil {
			return err
		}
		return write(filepath.Join(root, filepath.FromSlash(p)), b)
	})
	if err != nil {
		return err
	}
	if err := write(filepath.Join(root, "credits"), credits); err != nil {
		return err
	}
	for _, p := range pages {
		if err := write(filepath.Join(root, filepath.FromSlash(p.Path), "index.html"), []byte(Shell(string(index), repoName, p))); err != nil {
			return err
		}
	}
	return nil
}

// Shell is the client's index.html for one address. Everything on it is relative to the page itself,
// not to a <base>, since a tool that reads a page as text may not honour one: the assets, the canonical
// record page, and in the root element, until the client replaces it, a sentence linking that page. A
// meta tag says where s/ is, from which the client finds the site's root.
func Shell(index, repoName string, p Page) string {
	up := strings.Repeat("../", strings.Count(p.Path, "/"))
	here := up
	if here == "" {
		here = "./"
	}
	record := up + "../" + p.Record
	head := fmt.Sprintf(`<head>
    <meta name="phoropter-reader" content="%s">
    <link rel="canonical" href="%s">`, here, html.EscapeString(record))
	title := fmt.Sprintf("<title>%s · %s</title>", html.EscapeString(p.Title), html.EscapeString(repoName))
	body := fmt.Sprintf(`<div id="root"><p>This is <a href="%s">%s</a> (<code>%s</code>), read in the docs' reader, which draws it with a script. The page itself, the same without one, is <a href="%s">here</a>.</p></div>`,
		html.EscapeString(record), html.EscapeString(p.Title), html.EscapeString(p.Record), html.EscapeString(record))
	index = strings.Replace(index, "<head>", head, 1)
	index = strings.Replace(index, "<title>phoropter workshop</title>", title, 1)
	index = strings.ReplaceAll(index, `="./assets/`, `="`+here+`assets/`)
	return strings.Replace(index, `<div id="root"></div>`, body, 1)
}

func write(file string, b []byte) error {
	if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
		return err
	}
	return os.WriteFile(file, b, 0o644)
}
