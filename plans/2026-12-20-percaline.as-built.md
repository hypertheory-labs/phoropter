---
head: 088b9ee
---

# As built: `published/`, a box for product promised to others, and a page for each thing in it

It went as planned, except for which hosts get a raw address.

## Changed: Codeberg gets a raw address, and a self-hosted Gitea doesn't
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/rawURL().``

**Because (Claude):** the plan said GitHub and Gitea. GitHub is recognized by its address,
but a self-hosted Gitea, Jeff's included, looks like any other host, and a guessed raw
address would be wrong for GitLab and others. So it's GitHub, and Gitea where it can be
recognized: codeberg.org. Any other host gets none, and the page says so. The copy on the
site is always there.

## Chose: A guide's page and a published thing's page are one function
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/productPage().``

**Because (Claude):** the plan said shared machinery, not a copy. `GuidePage` now calls
`productPage` with what's different (the up link, the wording, extra facts and sections),
and a guide's page renders the same as before.

## Chose: An address keeps the folders, and a non-markdown file's extension
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/publishedSlug().``

**Because (Claude):** `published/a.md` and `published/a.json` would otherwise share a
page. `published/wire/data.json` is at `published/wire/data-json/`, and its bytes are at
`data.json` beside the page.

## Chose: `check` reads inline links, reference definitions and root-relative links
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/danglingLinks().``

**Because (Claude):** each is a way markdown reaches a file. A link to a heading (`#a`), or with a
scheme, is fine. A file that isn't markdown has no links to check, and `check` says so.

## Chose: `phoropter url` and `check` name a published thing's page
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/PageOf().``

**Because (Claude):** the plan didn't say, and both already name the page of a plan,
an as-built or the draft. A published thing has a page now, so they name it too.

## Answered: software-center's two documents pass `check` as they are
- where: ``scip-go gomod github.com/hypertheory-labs/phoropter . `github.com/hypertheory-labs/phoropter/internal/site`/CheckDoc().``

**Answer (Claude):** held. `intent.md` and `titles.md`, copied into `published/` in a
scratch repository, both pass: every link in them is absolute. software-center itself
wasn't touched, since moving them is its own plan.
