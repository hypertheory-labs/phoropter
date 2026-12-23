package site

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// The index store (batik). An index is a fact about one commit: in this
// package, at this sha, these symbols are defined on these lines. It never
// changes, so it's kept rather than recomputed.
//
//   - The indexes plans need (their base and as-built commits) are committed in
//     .phoropter/index/<sha>/<package>.json, so a plan's symbol anchors outlive
//     the toolchain that could index them. Only `phoropter index` writes there;
//     a build never writes into the repository it reads.
//   - Everything else, the generated commit's index above all, goes in a local
//     cache under $XDG_CACHE_HOME/phoropter (or ~/.cache/phoropter).
//
// A file holds only what phoropter reads, sorted, and not its own commit, so
// an unchanged package gives byte-identical files across commits and git
// stores them once. It names its scheme and indexer, so two schemes naming the
// same package read as missing rather than misread (seersucker). Packages are
// keyed `<scheme> <package>`, as PackageKey gives them.

const StoreDir = ".phoropter/index"

type stored struct {
	Indexer     string                    `json:"indexer"`
	Version     string                    `json:"version"`
	Scheme      string                    `json:"scheme,omitempty"`
	Package     string                    `json:"package"`
	Definitions map[string][3]interface{} `json:"definitions"`
}

func CacheDir() string {
	base := os.Getenv("XDG_CACHE_HOME")
	if base == "" {
		home, _ := os.UserHomeDir()
		base = filepath.Join(home, ".cache")
	}
	return filepath.Join(base, "phoropter")
}

// fileOf is a package name as a file name: @scope/name becomes @scope+name.
func fileOf(pkg string) string { return strings.ReplaceAll(pkg, "/", "+") + ".json" }

func splitKey(key string) (string, string) {
	i := strings.Index(key, " ")
	return key[:i], key[i+1:]
}

// Serialize writes one package's index: keys sorted, as the TypeScript
// version wrote it, so files written by either read the same.
func Serialize(found Found, pkg string, defs map[string]Definition) string {
	keys := make([]string, 0, len(defs))
	for k := range defs {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var b strings.Builder
	fmt.Fprintf(&b, "{\n \"indexer\": %s,\n \"version\": %s,\n \"scheme\": %s,\n \"package\": %s,\n \"definitions\": {", jsonString(found.Indexer), jsonString(found.Version), jsonString(found.Scheme), jsonString(pkg))
	for i, k := range keys {
		d := defs[k]
		if i > 0 {
			b.WriteString(",")
		}
		fmt.Fprintf(&b, "\n  %s: [\n   %s,\n   %d,\n   %d\n  ]", jsonString(k), jsonString(d.File), d.StartLine, d.EndLine)
	}
	if len(keys) > 0 {
		b.WriteString("\n ")
	}
	b.WriteString("}\n}\n")
	return b.String()
}

// jsonString encodes as JavaScript's JSON.stringify does: no HTML escaping.
func jsonString(s string) string {
	var b bytes.Buffer
	enc := json.NewEncoder(&b)
	enc.SetEscapeHTML(false)
	enc.Encode(s)
	return strings.TrimSuffix(b.String(), "\n")
}

func deserialize(text string) (string, map[string]Definition, error) {
	var s stored
	if err := json.Unmarshal([]byte(text), &s); err != nil {
		return "", nil, err
	}
	defs := map[string]Definition{}
	for k, v := range s.Definitions {
		file, _ := v[0].(string)
		start, _ := v[1].(float64)
		end, _ := v[2].(float64)
		defs[k] = Definition{Symbol: k, File: file, StartLine: int(start), EndLine: int(end)}
	}
	scheme := s.Scheme
	if scheme == "" {
		scheme = "scip-typescript" // files written before seersucker
	}
	return scheme, defs, nil
}

// Found is what indexing one scheme's packages at one commit found:
// definitions by package. A package the indexer couldn't find is absent.
type Found struct {
	Indexer, Version, Scheme string
	Packages                 map[string]map[string]Definition
}

type Indexer func(repo *Repo, sha, scheme string, packages []string) (Found, error)

// DefaultIndexer runs the scheme's indexer on the commit, checked out on its own.
func DefaultIndexer(repo *Repo, sha, scheme string, packages []string) (Found, error) {
	defer timed("index: running an indexer on a checkout")()
	info := IndexerFor(scheme)
	if info == nil {
		return Found{}, fmt.Errorf("no indexer for %s here (phoropter-index-%s isn't on PATH)", scheme, scheme)
	}
	tree, err := repo.Checkout(sha)
	if err != nil {
		return Found{}, err
	}
	defer RemoveDir(tree)
	out, err := RunIndexer(info.Command, info.Cwd, tree, packages)
	if err != nil {
		return Found{}, err
	}
	found := Found{Indexer: out.Indexer, Version: out.Version, Scheme: scheme, Packages: map[string]map[string]Definition{}}
	for _, pkg := range packages {
		if defs, ok := DefinitionsOf(out, pkg); ok {
			found.Packages[pkg] = defs
		}
	}
	return found, nil
}

// Lookup is what resolving at one commit gets: the definitions found, and the
// package keys that couldn't be indexed, whose anchors show no-index.
type Lookup struct {
	Definitions map[string]Definition
	Failed      map[string]string
}

type memo struct {
	defs map[string]Definition
	err  string
}

type Store struct {
	Repo    *Repo
	cache   string
	indexer Indexer
	memory  map[string]memo
	// Asked is every (sha, package key) a build asked for, so `phoropter index`
	// knows what to write. Keys in order of asking.
	Asked     map[string]map[string]bool
	AskedSHAs []string
	// describe is what an indexer says of itself, its name and version, for a
	// scheme ("" when there's none); trees is each commit's code, by codeTree
	// (zanella).
	describe func(scheme string) (indexer, version string)
	trees    map[string]string
}

// describeIndexer is the installed indexer's own name and version (`--describe`).
func describeIndexer(scheme string) (string, string) {
	if info := IndexerFor(scheme); info != nil {
		return info.Indexer, info.Version
	}
	return "", ""
}

func NewStore(repo *Repo, cache string, indexer Indexer) *Store {
	if cache == "" {
		cache = CacheDir()
	}
	if indexer == nil {
		indexer = DefaultIndexer
	}
	// One cache per repository, keyed by its path.
	sum := sha256.Sum256([]byte(repo.Dir))
	return &Store{Repo: repo, cache: filepath.Join(cache, "index", hex.EncodeToString(sum[:])[:16]), indexer: indexer, memory: map[string]memo{}, Asked: map[string]map[string]bool{},
		describe: describeIndexer, trees: map[string]string{}}
}

// recordDirs hold no code, by the premise that the record grounds the product
// and isn't it (bombazine), so no index depends on them.
var recordDirs = map[string]bool{"plans": true, SnapshotDir: true, ".phoropter": true, DraftsDir: true}

// codeTree names a commit's code: git's hash of each top-level entry, less the
// record's. Any change to the product changes it; a commit that only adds plans
// or retakes a view doesn't. "" when git can't say.
func (s *Store) codeTree(sha string) string {
	if t, ok := s.trees[sha]; ok {
		return t
	}
	out, err := s.Repo.git("ls-tree", sha)
	t := ""
	if err == nil {
		var kept []string
		for _, line := range strings.Split(strings.TrimSpace(out), "\n") {
			if i := strings.IndexByte(line, '\t'); i >= 0 && !recordDirs[line[i+1:]] {
				kept = append(kept, line)
			}
		}
		sum := sha256.Sum256([]byte(strings.Join(kept, "\n")))
		t = hex.EncodeToString(sum[:])
	}
	s.trees[sha] = t
	return t
}

// codePath is where an index is kept by what made it: the indexer and its
// version, the package, and the commit's code (zanella). "" when the commit's
// code can't be named, or the scheme has no indexer to name.
func (s *Store) codePath(sha, key string) string {
	scheme, pkg := splitKey(key)
	indexer, version := s.describe(scheme)
	tree := s.codeTree(sha)
	if tree == "" || indexer == "" {
		return ""
	}
	sum := sha256.Sum256([]byte(strings.Join([]string{scheme, pkg, indexer, version, tree}, "\x00")))
	return filepath.Join(s.cache, "by-code", hex.EncodeToString(sum[:])[:32]+".json")
}

func (s *Store) CommittedPath(sha, key string) string {
	_, pkg := splitKey(key)
	return filepath.Join(s.Repo.Dir, StoreDir, sha, fileOf(pkg))
}

func (s *Store) cachedPath(sha, key string) string {
	_, pkg := splitKey(key)
	return filepath.Join(s.cache, sha, fileOf(pkg))
}

func (s *Store) IsCommitted(sha, key string) bool {
	_, ok := s.readAt(s.CommittedPath(sha, key), key)
	return ok
}

// Lookup gives the definitions at one commit for these package keys: from the
// committed store, then the cache, then each scheme's indexer, run once for
// whatever of its packages is missing, filling the cache.
func (s *Store) Lookup(sha string, keys map[string]bool) *Lookup {
	l := &Lookup{Definitions: map[string]Definition{}, Failed: map[string]string{}}
	missing := map[string][]string{}
	var schemes []string
	sorted := make([]string, 0, len(keys))
	for k := range keys {
		sorted = append(sorted, k)
	}
	sort.Strings(sorted)
	for _, key := range sorted {
		if s.Asked[sha] == nil {
			s.Asked[sha] = map[string]bool{}
			s.AskedSHAs = append(s.AskedSHAs, sha)
		}
		s.Asked[sha][key] = true
		m, ok := s.memory[sha+" "+key]
		if !ok {
			if defs, found := s.read(sha, key); found {
				m, ok = memo{defs: defs}, true
			}
		}
		switch {
		case ok && m.err != "":
			l.Failed[key] = m.err
		case ok:
			for k, d := range m.defs {
				l.Definitions[k] = d
			}
		default:
			scheme, pkg := splitKey(key)
			if missing[scheme] == nil {
				schemes = append(schemes, scheme)
			}
			missing[scheme] = append(missing[scheme], pkg)
		}
	}
	for _, scheme := range schemes {
		pkgs := missing[scheme]
		found, err := s.indexer(s.Repo, sha, scheme, pkgs)
		for _, pkg := range pkgs {
			key := scheme + " " + pkg
			var m memo
			switch defs, ok := found.Packages[pkg]; {
			case err != nil:
				m.err = strings.SplitN(err.Error(), "\n", 2)[0]
			case !ok:
				m.err = fmt.Sprintf("%s found no package %s", found.Indexer, pkg)
			default:
				m.defs = defs
				text := Serialize(found, pkg, defs)
				s.write(s.cachedPath(sha, key), text)
				if code := s.codePath(sha, key); code != "" {
					s.write(code, text)
				}
			}
			s.memory[sha+" "+key] = m
			if m.err != "" {
				l.Failed[key] = m.err
				continue
			}
			for k, d := range m.defs {
				l.Definitions[k] = d
			}
		}
	}
	return l
}

func (s *Store) readAt(path, key string) (map[string]Definition, bool) {
	b, err := os.ReadFile(path)
	if err != nil {
		return nil, false
	}
	scheme, defs, err := deserialize(string(b))
	want, _ := splitKey(key)
	if err != nil || scheme != want {
		return nil, false
	}
	return defs, true
}

func (s *Store) read(sha, key string) (map[string]Definition, bool) {
	defer timed("read: an index from the store")()
	remember := func(defs map[string]Definition) (map[string]Definition, bool) {
		s.memory[sha+" "+key] = memo{defs: defs}
		return defs, true
	}
	if defs, ok := s.readAt(s.CommittedPath(sha, key), key); ok {
		return remember(defs)
	}
	if defs, ok := s.readCurrent(s.cachedPath(sha, key), key); ok {
		return remember(defs)
	}
	// The same code, indexed at another commit: kept under this one too, so
	// `phoropter index` and the reminder of what isn't committed find it.
	if code := s.codePath(sha, key); code != "" {
		if defs, ok := s.readCurrent(code, key); ok {
			if b, err := os.ReadFile(code); err == nil {
				s.write(s.cachedPath(sha, key), string(b))
			}
			return remember(defs)
		}
	}
	return nil, false
}

// readCurrent is readAt for the machine's cache: an index another version of
// its indexer made isn't used (zanella). A scheme with no indexer here keeps
// what it has, since nothing could make it again.
func (s *Store) readCurrent(path, key string) (map[string]Definition, bool) {
	defs, ok := s.readAt(path, key)
	if !ok {
		return nil, false
	}
	scheme, _ := splitKey(key)
	if indexer, version := s.describe(scheme); indexer != "" {
		b, _ := os.ReadFile(path)
		var st stored
		if json.Unmarshal(b, &st) != nil || st.Indexer != indexer || !strings.HasPrefix(st.Version, version) {
			return nil, false
		}
	}
	return defs, true
}

// Failure is an index a build needed that couldn't be built here, and why.
type Failure struct {
	SHA, Key, Reason string
}

// Uncommitted is what a build asked for at these commits that isn't in
// .phoropter/index/: the (sha, package key) pairs in this machine's cache, which
// `phoropter index` can commit, and the ones that couldn't be built at all
// (habutai). A pair neither cached nor failed isn't listed.
func (s *Store) Uncommitted(shas map[string]bool) (cached [][2]string, failed []Failure) {
	for _, sha := range s.AskedSHAs {
		if !shas[sha] {
			continue
		}
		var keys []string
		for k := range s.Asked[sha] {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			if s.IsCommitted(sha, k) {
				continue
			}
			if m, ok := s.memory[sha+" "+k]; ok && m.err != "" {
				failed = append(failed, Failure{SHA: sha, Key: k, Reason: m.err})
				continue
			}
			if _, ok := s.readAt(s.cachedPath(sha, k), k); ok {
				cached = append(cached, [2]string{sha, k})
			}
		}
	}
	return cached, failed
}

// Commit is `phoropter index`: it commits the index of one (sha, package key)
// into the repository, from the cache or by indexing. It returns the path
// written, or "" when it was already there or couldn't be indexed.
func (s *Store) Commit(sha, key string) string {
	path := s.CommittedPath(sha, key)
	if s.IsCommitted(sha, key) {
		return ""
	}
	s.Lookup(sha, map[string]bool{key: true})
	b, err := os.ReadFile(s.cachedPath(sha, key))
	if err != nil {
		return ""
	}
	s.write(path, string(b))
	return path
}

func (s *Store) write(path, text string) {
	os.MkdirAll(filepath.Dir(path), 0o755)
	os.WriteFile(path, []byte(text), 0o644)
}
