---
at: 5c58159
---

# Serving the site

**View (Jeff and Claude):** `phoropter` in a repository serves that one repository, on port 4173 or the next free one, and `phoropter url` says where for anyone who asks, the agent or the person. Served, it follows HEAD: a new commit rebuilds it, and when HEAD can't be built, every page says so and keeps showing the last commit that built. Several servers can run at once, by design. Whoever needs the pages first starts it: the person, to read a draft before bringing an agent in, or the agent, in the background, when `url` finds none.

**Read this when** someone asks how to run phoropter, where the pages are, why a page looks out of date, or why they have to keep a terminal open for it. It's how serving works today, and the friction it still has.

**How sure we are:** in daily use since batik and poplin (2026-10-31 and 11-01), on Linux and macOS, and on Windows for one trial (chiffon). Its one collision on a trial (the agent and Jeff both on 4173) came from a stale binary's `url`, not the design.

**Not settled:** who starts the server is part of the person-and-agent dance we don't know enough about yet. Jeff stopped the server, ran `phoropter url`, and expected it to start one, but it doesn't. The open alternative is one server per machine, every repository under its own path (`http://localhost:4173/<repo>/`). Jeff: "I *think* this is the right call." It would be a revisit of batik, asked in batik's frame. Two repositories can share a name (every clone of a course repository does), and `--at` serves an old commit, so the path has to name more than a repository. Every link is relative, so a prefix should move none of them, and GitHub Pages serves under `/<repo>/` too, so one check covers both.

**Evidence wanted:** in the next trials, who starts the server and when, and whether anyone keeps a terminal open just for it.

**What it's for:** knowing what we have before the one-server revisit is drafted. When it's drafted, this view is what the draft says it changes.

- `plans/2026-10-31-batik.md › The port is 4173, or the next free one`
- `` plans/2026-10-31-batik.md › `phoropter url` says where the server is, for the agent and the UI ``
- `plans/2026-11-01-poplin.md › The dev server follows HEAD`
- `plans/2026-11-01-poplin.md › A key menu when the server runs in a terminal, as Vite has`
- `plans/2026-11-01-poplin.md › The agent block says who runs the server, and the guide doesn't need one`
    The agent starts it in the background when `url` finds none, and in the background nothing reads stdin.
- `plans/2026-11-19-chiffon.md › A server is alive when its port answers`
- `plans/2026-11-20-taffeta.md › Every page the dev server sends says HEAD couldn't be built, and why`
    Against: the friction Jeff named on 2026-11-19 still stands: "I think it would be awkward to have every user have to have a terminal dedicated to running the server."
