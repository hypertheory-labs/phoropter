# Seed: publish the site, on GitHub Pages or anywhere static

From Jeff: "the ability to publish the site as a github pages thing." Gimlet chose a
static site generator so a site could be "published, compared, or read from `file://`".

**The local half already exists** (Jeff asked, 2026-12-12): `phoropter build` writes the
static site, and any static server or `file://` serves it. A built site holds only
testimony: no drafts, no notes on landed plans, no lenses, no Now. So the first step of a
plan is the CI half:

- **A workflow** on push to main: check out with full history (plans name old commits),
  set up the indexers' toolchains, `phoropter build`, upload to Pages. It will show the
  indexer friction, which is worth seeing.
- **The committed index store pays off here:** the runner never re-indexes a plan's old
  commit. Only HEAD gets indexed (`shelf/indexing.md`'s correction: HEAD's index is local).
- **Pages serves under `/<repo>/`.** Phoropter's links are relative, which should work but
  needs checking (`shelf/one-server.md` has the same prefix question).
- **Opt in, never default:** some repositories' plans shouldn't be public. A workflow file
  `init` offers, or only documentation; not a `publish` command until it's wanted.

**The reader is a stranger** (Jeff, 2026-12-12, from the home-page seed): phoropter's own
site as its GitHub Page is the best demo it has, since the product is the site. Chintz made
the home page a front door (the README's first paragraph, views, lists with counts), and
its guess "a stranger can say what the project is from the home page alone" is what a
published site would test. Still to do before publishing: quiet the "Already here"
sections (a heading anchor lists the whole file). Phoropter first; software-center moves
to Gitea, which has no Pages.
