# How phoropter serves a repository

Read this when you want to run phoropter, find where its pages or the workshop are, work out why a
page looks out of date, or wonder why there are so many ports.

## One repository, one server

`phoropter`, run in a repository, serves that one repository, on port 4173 or the next free one.
`phoropter url` prints where a running server is, for you or an agent; it never starts one. Run in a terminal, it has a key menu (`h` and enter); run in the background,
by an agent, it reads nothing from the terminal.

Each repository gets its own server, so working across three repositories means three servers and
three ports. That's the friction people notice first.

## Two things at one address

A server serves two things:

- **the record**, at `/`: the pages phoropter builds from the plans, the code and git. Every page
  carries a policy that nothing on it runs, posts a form or frames another page.
- **the workshop**, at `/s/`: phoropter's own app, from the client built into the binary, where the
  record gets made.

The record never links into `/s/`, so the terminal says where the workshop is when the server
starts, and `phoropter ui` prints it again. `--no-workshop` serves the record alone. Every page
says it's served locally, so it can't be mistaken for the published site.

```mermaid
flowchart LR
  B[Browser] -->|/| R[The record: static pages, no script]
  B -->|/s/| W[The workshop: the app]
  W -->|reads, as any client does| R
  W -->|writes only| D[drafts/ and its settings file]
```

## Following HEAD, without waiting for it

A server follows HEAD. When a request notices a new commit, it starts a build in the background and
is answered from the last site; when the new site is ready, it's swapped in whole. A refresh shows
the old commit, then the new one, never half of each. The commit is in every page's title, which is
how to tell which you're looking at: nothing yet tells the workshop when a build has finished.
Phoropter's own site takes about ten seconds to build.

When HEAD can't be built, every page says so and why, and keeps showing the last commit that built.

## When a page looks out of date

Three things, in the order they usually are:

1. **The build is still running.** Refresh in a few seconds, and check the commit in the title.
2. **The server is an old binary.** A server keeps the client and the code it started with, so
   after phoropter itself is rebuilt, a running server shows the old pages and the old workshop
   until it's restarted.
3. **HEAD can't be built.** Every page says so; the reason is on the page.

## What serving never does

Serving and building never touch the network. Phoropter reaches outside the repository only when
someone runs it to.

The workshop can read another repository's *published* site, but the browser does that, not the
server, and only from a site that allows it. It can't read another local phoropter: allowing that
on your own machine would let any page you visit read your drafts through it.

## Building instead of serving

`phoropter build` writes the same record as a static site, for publishing; it never contains the
workshop or a draft. `phoropter build --timings` says where a build's time went.
