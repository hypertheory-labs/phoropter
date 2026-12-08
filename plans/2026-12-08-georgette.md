---
base: c571dbe
---

# `phoropter version` says the version, and a path that isn't there is an error

Issue #8, from an agent using phoropter in another repository: it ran `phoropter
version` to get the version for a bug report, and got a second server. Any first word
that isn't a command is taken as the `[path]` to serve. `repoRoot` walks up from a path
whether or not it exists, so `version` became the repository around the current
directory. `--version` says "flag provided but not defined". The version is already
known: `version()` reads the build's vcs stamp, and the served guide shows it. But only
a running server shows it.

Jeff's comment on the issue (2026-12-06) makes this a prerequisite. When the guide is
published for other repositories to adopt, it will say which phoropter reads its
format. An agent can act on "requires phoropter ≥ X" only if it can ask the installed
binary without starting anything.

## Decision: `phoropter version` and `--version` print the version and exit
- where: `main.go`
- quote: `case "init", "doctor", "build", "index", "url", "symbols", "affected", "ui", "indexers", "guide", "help", "-h", "--help":`

**Because (the issue, then Claude, not asked):** a person or an agent will try both, and
they cost one line each. Both print `phoropter <version>`, using the same `version()`
the guide page uses, for example `phoropter commit c571dbe`, or `phoropter version
v0.0.0-…` for a binary `go install` built from the module proxy. They need no
repository and no server, like `guide` and `indexers`. They go in `usage` and in the
command's opening comment.

## Decision: A path argument that doesn't exist is an error, saying it isn't a command either
- where: `main.go`
- quote: `root := repoRoot(start)`

**Because (the issue, then Claude, not asked):** walking up from a path that isn't there
turns any typo (`phoropter vesion`, `phoropter ../mock-contrl`) into serving or building
some other repository without a word. The message names both readings, since the
first word could have been meant as either: `phoropter: version isn't a command, or a
path here; phoropter help lists the commands`. This covers every command whose
positional is a path (serving, `init`, `doctor`, `build`, `index`, `url`). A path that
exists still works as it does today, a file included: the walk up finds its
repository. `symbols` and `affected` take files, not a path to serve, and stay as they
are: a file that's been deleted can still have entries anchored in it, and `affected`
should list them.

## Decline: Putting the plan format's version in `phoropter version` now
**Because (Claude, not asked):** the format has no version yet. The comment on #8 asks
for two things in the published guide: the format's version, and the minimum phoropter
that reads it. Both change only when the format does. Deciding what a format version
is belongs to the plan that publishes the guide. That plan can add it to this output,
which is where an agent will already be asking.

## Guess: A binary from `go install …@latest` prints a version someone can report
**Disproved if:** `phoropter version` from a binary installed through the module proxy
prints `version (devel)`, an empty version, or "an unknown version". Such a build has
no vcs stamp, so `version()` falls back to the module's version, which should be the
pseudo-version naming the commit. That can't be tested until this is pushed.
