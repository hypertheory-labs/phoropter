---
at: d9f5672
---

# Serving: one repository per server, the record and the workshop at one address

**View (Claude, retaken after buckskin, grenfell and bunting, from the 7 entries since the last take and the day's servers; the last take was Claude's at Jeff's ask, after serge; not yet read by Jeff):**
`phoropter` in a repository serves that one repository, on port 4173 or the next free one,
and `phoropter url` says where. It serves two things at that address: the record at `/`, which
follows HEAD, and the workshop at `/s/`, from the client built into the binary. Following HEAD
no longer means waiting for it: since buckskin, the request that notices a new commit starts a
build in the background and is answered from the last site, which is swapped out whole when the
new one is ready, so a refresh shows the old commit, then the new one, never half of each. A
build of phoropter's own site takes about ten seconds since grenfell (53 before; it was asking
git the same question about renames 390 times), so the gap is short, and nothing yet tells the
workshop when it ends: the commit is in every page's title. When HEAD can't be built every page
says so and keeps showing the last commit that built. The terminal says where both are,
`phoropter ui` prints the workshop's again, and `--no-workshop` serves the record alone. Every
page it serves says it's local, so it can't be mistaken for the published site, and every
record page carries a policy that nothing on it runs, posts or frames. Serving never touches the
network; since bunting the workshop reads other repositories' published sites, but the
browser does that, not the server, and only for sites that allow it, which rules out another
local server (any page you visit could read your drafts through it if it allowed reads). One
server per repository still holds, and the friction is still ports: on 2026-12-23 the same four
ran (help-desk, software-center, the parked org draft and phoropter, on 4173, 4174, 4176 and
4177), and two binaries were again behind: a server keeps the client and the code it started
with, so each rebuild of phoropter meant restarting the servers by hand, and the org draft's
server is still on an old one.

**Read this when** someone asks how to run phoropter, where the pages or the workshop are,
why a page looks out of date, or why there are so many ports.

**How sure we are:** in daily use since batik and poplin (2026-10-31 and 11-01), on Linux
and macOS, and on Windows for one trial (chiffon); the workshop at `/s/` since serge, three
days; the background build since buckskin, one day, checked on 4177 by refreshing through a
commit. The four servers and twelve forwarded ports are one day, but it was a day of
ordinary work across three repositories, which is what the fixtures are for now.

**Not settled:** one server per machine, every repository under its own path
(`http://localhost:4173/<repo>/`). Jeff "*think*s this is the right call" (last take), and
today's ports argue for it more than anything before: one forward, one address to remember.
It would be a revisit of batik. Two repositories can share a name, and `--at` serves an old
commit, so the path has to name more than a repository. The record's links are relative, so a
prefix moves none of them, and GitHub Pages serves under `/<repo>/` too. The workshop is the
new question: its client routes from `/s/` and calls `/api/` at the root, so under a prefix
each repository's workshop needs its own base, and its token stays one per repository. Who
starts the server is still part of the person-and-agent dance; `phoropter url` still doesn't
start one.

**Evidence wanted:** a week of ports: how many servers, who started each, and whether Jeff
forwards one per repository or stops reading some because of it. A stale binary caught
serving: whether every page should say which binary built it.

**What it's for:** knowing what we have before the one-server revisit is drafted. When it's
drafted, this view is what the draft says it changes, and the workshop's base path is part
of it. Telling the workshop that a build has finished waits for a second reason to push to the
browser (the magnet on immutable plan pages has three candidates now).

- `plans/2026-10-31-batik.md › The port is 4173, or the next free one`
- `` plans/2026-10-31-batik.md › `phoropter url` says where the server is, for the agent and the UI ``
- `plans/2026-11-01-poplin.md › The dev server follows HEAD`
- `plans/2026-12-22-buckskin.md › The request that notices HEAD moved starts the build and is served the last site`
    Following HEAD without waiting for it.
- `plans/2026-12-22-buckskin.as-built.md › A swap checks HEAD again on the next request`
- `plans/2026-12-23-grenfell.md › Renames come from one log of the whole history, read once a build`
    Why the gap after a commit is ten seconds, not fifty.
- `plans/2026-11-01-poplin.md › A key menu when the server runs in a terminal, as Vite has`
- `plans/2026-11-01-poplin.md › The agent block says who runs the server, and the guide doesn't need one`
    The agent starts it in the background when `url` finds none, and in the background nothing reads stdin.
- `plans/2026-11-19-chiffon.md › A server is alive when its port answers`
- `plans/2026-11-20-taffeta.md › Every page the dev server sends says HEAD couldn't be built, and why`
- `plans/2026-12-13-pongee.as-built.md › Served pages say they're local`
- `` plans/2026-12-21-serge.md › `phoropter` says where the workshop is, and `--no-workshop` serves without it ``
    One server, two things served; the terminal says where the second is, since the record never links to it.
- `` plans/2026-12-21-serge.md › Nothing on the record's pages runs or frames, and the workshop's endpoints need a token ``
- `` plans/2026-12-21-serge.md › The client moves in under `ui/`, and the binary embeds its build ``
    Against: the client is fixed when the binary is built, so a running server shows its old client until it's restarted.
- `` plans/2026-12-21-serge.md › `access-control-allow-origin` on phoropter's own dev server, so `/s/` can read another local site ``
    Why one server per repository can't simply read another's: on loopback, that header would let any page you visit read a private record.
- `plans/2026-12-23-bunting.md › Reading another local phoropter's site`
    Still declined when the workshop learned to read published sites.
- `internal/workshop/app.go`
    quote: `func Front(record, workshop http.Handler) http.Handler {`
    Where the record and the workshop meet: the workshop's paths to the workshop, everything else to the record, with its policy.
- `premises.md`
    quote: `**Phoropter reaches outside the repository only when someone runs it to.**`
    Serving and building never touch the network.
- `snapshots/workshop.md`
    What the second thing served is for.
