---
head: fe66c19
---

# As built: georgette

Built as planned. `go test -count=1 ./...` passes. A new test runs the built binary from a
directory outside any repository and checks that `version` and `--version` each print a
`phoropter …` line and exit 0. It also checks that `vesion`, `build nope` and `url nope`
each fail with the new message. By hand, in this repository, `phoropter version` printed
`phoropter commit 4e6dd26, with uncommitted changes` before the work was committed.

## Chose: Checking only that the path exists, before the walk up
- where: `main.go`
- quote: `if _, err := os.Stat(start); err != nil {`

**Because (Claude, not asked):** it's the smallest check that does what the plan says. A
directory or a file that exists goes on to `repoRoot` as before, so `phoropter
../mock-control` and a path to a file inside a repository behave as they did. Any
`Stat` error counts as "not here", a permission error included, since phoropter
couldn't read that repository anyway.

## Answered: A binary from `go install …@latest` prints a version someone can report
**Answer (Claude):** not tested. It needs this pushed and installed through the module
proxy. The fallback, `info.Main.Version`, is unchanged from before this work.
