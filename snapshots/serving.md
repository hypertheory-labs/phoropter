---
at: a2abe19
---

# Serving: one repository per server, the record and the workshop at one address

**View (Claude, retaken at Jeff's ask after serge brought the workshop in, from the 17 entries since the last take and a day of running four servers at once; the last take was Jeff and Claude's; not yet read by Jeff):**
`phoropter` in a repository serves that one repository, on port 4173 or the next free one,
and `phoropter url` says where. It serves two things at that address now: the record at `/`,
which follows HEAD (a new commit rebuilds it, and when HEAD can't be built every page says so
and keeps showing the last commit that built), and the workshop at `/s/`, from the client
built into the binary. The terminal says where both are, `phoropter ui` prints the workshop's
again, and `--no-workshop` serves the record alone. Every page it serves says it's local, so
it can't be mistaken for the published site, and every record page carries a policy that
nothing on it runs, posts or frames. Serving never touches the network. Whoever needs the
pages first starts it, and in practice that's the agent, in the background, when `url` finds
none. What changed underneath is how much one server is: before, a person ran phoropter and
phoropter-ui, two servers per repository; now it's one. What didn't change is one server per
repository, and that's where the friction has moved: on 2026-12-21 four were running
(phoropter, software-center, help-desk, and a parked org draft on 4173, 4174, 4176 and 4177),
Jeff reads them over ssh, forwarding each port, and had twelve forwarded before closing them
all and asking which was which. Two servers were also found running binaries older than the
features being checked, and the `phoropter` first on PATH was an older install; a served page
says which binary built it only on the guide's page.

**Read this when** someone asks how to run phoropter, where the pages or the workshop are,
why a page looks out of date, or why there are so many ports.

**How sure we are:** in daily use since batik and poplin (2026-10-31 and 11-01), on Linux
and macOS, and on Windows for one trial (chiffon); the workshop at `/s/` since serge, one
afternoon. The four servers and twelve forwarded ports are one day, but it was a day of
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
of it.

- `plans/2026-10-31-batik.md › The port is 4173, or the next free one`
- `` plans/2026-10-31-batik.md › `phoropter url` says where the server is, for the agent and the UI ``
- `plans/2026-11-01-poplin.md › The dev server follows HEAD`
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
- `internal/workshop/app.go`
    quote: `func Front(record, workshop http.Handler) http.Handler {`
    Where the record and the workshop meet: the workshop's paths to the workshop, everything else to the record, with its policy.
- `premises.md`
    quote: `**Phoropter reaches outside the repository only when someone runs it to.**`
    Serving and building never touch the network.
- `snapshots/workshop.md`
    What the second thing served is for.
