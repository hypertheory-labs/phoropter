---
base: 613cf5c
---

# `published/`: a box for product promised to others, and a page for each thing in it

Bombazine set the words: `published/` is product promised to others, beside `guides/`,
product for us, and `snapshots/`, record. This plan makes phoropter read the box. It's the
first of the code plans bombazine ordered. Adopting comes next, then the org repository,
which is the one Jeff takes to phoropter-ui.

Jeff, on what goes in the box (2026-12-20): "Something existing in the published directory
is something published. Call it what you want. Recipes for cookies, whatever." There are
other boxes too, such as a book with views grounding it, published by a publisher, not in
`published/`. And most of the questions Jeff asked while thinking this through are
questions the system can be asked, not questions this plan has to answer.

The first facing view of a published thing was taken before this plan,
`snapshots/using-phoropter.md`. It showed what a publisher needs to see about its own
document: what rests on it, what's touched it since, every change with its plan, and
whether each change added to the promise or withdrew from it.

## Decision: Anything under `published/` is published
- where: `guide.md › Working with plans › Published documents`
- quote: `Phoropter doesn't list or adopt published`

**Because (Jeff):** no list of kinds and no frontmatter required. A markdown file is shown
as a page. Any other file is shown as text if it's text, and listed if it isn't. Folders
inside `published/` are allowed and kept in the address. The guide's sentence saying
phoropter doesn't list them yet becomes one saying it lists them, and that adopting is
still to come.

## Decision: Each published thing has a page shaped like a guide's, and more
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/GuidePage().``

**Because (Claude, from taking the guide's view):** a published document is product, as a
guide is, so its page shows the same things: what it rests on, what's touched it since it
last changed, and its history with each commit's plan. Those are what a consumer reads to
find the reasons that the document itself doesn't carry. It adds two things:

- **The views facing it:** every snapshot whose evidence cites it. Its facing view is the
  publisher's record of what it promises, so the page leads to it.
- **Where to fetch it at this commit:** the file itself, copied into the built site
  beside its page, and, when origin is a host phoropter knows, the host's raw address at
  the site's commit. That raw address is durable for any commit, which sidesteps gauze's
  decline of a site per commit. It's the address an adopted copy will record.

The code shares the guide page's machinery and doesn't copy it.

GitHub and Gitea get a raw address (Claude, unanswered, so its fallback), the two hosts
these repositories use, built from the address chenille already derives from origin. Any
other host gets none, and the page says so; the copy on the site is still there.

## Decision: The site lists them at `published/`, and the home page counts them
- where: `internal/site/render.go`
- quote: `listItem(here, "guides/", "guides", "How we do things here, phoropter’s own guide first", len(s.Guides)+1, "guide", "guides"),`

**Because (Claude, not asked):** the same way guides and views are listed under
"Everything, listed". A repository with nothing published shows a count of 0 and the list
page says what the box is for. There's no header link. The header links what a person
reads to understand this repository, and `published/` is what other repositories read.

## Decision: `check` reads a published file, and fails a link that would dangle
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/CheckDoc().``

**Because (bombazine's premise, then Claude):** product holds no anchors, so it can be
fetched alone. Plans' anchor syntax never appears in product. The way a published
document reaches back into its own repository is a relative link that leaves
`published/`, like `../src/Asked.cs`, which works on the site and dangles in someone else's
copy. `check published/<file>` lists each such link and exits 1. A link to another file
in `published/`, or an absolute one (intent.md's links to GitHub), is fine.

## Decision: The profile names the new pages and properties
- where: `internal/site/profile.go`

**Because (the rels and microdata are a public API):** these are additions only. A
`published` item on the list. A `publishedPage` with `title`, `file`, `restsOn`, `since`,
`change`, `facedBy` (each view citing it), `copy` (the file on the site) and `source` (the
raw address at the commit, when there is one). The list page is linked `rel="index"` from
home, as the others are.

## Decline: Naming the intended readers, or a visibility field
**Because (Claude, then Jeff):** norn asks a publisher to name its readers, because "others
is not everyone". Here the readers are "those that have access to this repo" (Jeff), or more
exactly whoever can read where it's served: a public site built from a private repository
has more readers than the repository. An adopted copy records the visibility it found when
fetched (the adopting plan). Nothing in the box needs to say it.

## Decline: Marking a change as an addition or a withdrawal
**Because (Claude, then Jeff):** taking the guide's view showed it's the question a
retake asks of a published document, and that's a judgment, made in the view. Jeff: told
"look at the new version of X", an agent "absolutely, in almost every case" reads the
publisher's view too. That's why the page leads to the views facing it: the judgment is
made by whoever reads the view. The page gives the history and the plans. The document
still has to stand on its own, though. The view isn't written to be handed over, a
consumer needs clauses it can hold in its own copy, quote and decline, and a document that
only says "go look at the view" promises nothing. The document is the promise; the view is
why, and how sure.

## Decline: Moving phoropter's guide into `published/`
**Because (bombazine's order):** the guide's published home is the org repository, two
plans from now. Until then phoropter's `published/` is empty. The first real contents are
software-center's `intent.md` and `titles.md`, moved out of `.norn/published/` in a
software-center plan, which can go right after this one, because publishing needs no
adopting.

## Guess: software-center's two documents pass `check` as they are
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/CheckDoc().``

**Disproved if:** moving `intent.md` or `titles.md` into `published/` finds a relative link
that leaves the folder. Then even a document written to be handed over reached back into
its own repository, and the guide should say so more plainly.
