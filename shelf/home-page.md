# Seed: the home page as an index

Jeff, 2026-12-11, working from the browser instead of the TUI: "now that I'm living in
the browser more, we have to make the index page more of an index page - need links to
snapshots, etc."

Calico made the home page short (recent plans, open guesses, ways in) and moved the full
lists behind `rel="index"` links. Since then, `guesses/` (moire) and `snapshots/` (tabby)
were added, and each is one link in a paragraph or the "Ways in" list. For someone
browsing, every list should be one obvious click: plans, guesses, snapshots, files,
symbols, lenses (dev server only), and the draft when there is one. Maybe that's a nav
on every page rather than more on the home page.

To weigh: the header already has home, lenses, guide and profile; a nav is on every page,
so it's part of what an agent reads; and the profile's `index` rel already names every
list, so this may be mostly layout, not new API.

## A second reader: a stranger, from a GitHub Page

Jeff, 2026-12-12: phoropter's own built site could be the project's GitHub Page. That's the
best demo phoropter has, since the product is the site. That reader needs a front door, not
an index: what this is, and where to start, before 111 plans. So the home page serves two
readers, and the stranger is the harder one. Also before publishing:
- quiet the "Already here" sections (a heading anchor lists the whole file);
- add a CI job to build the site, which will show the indexer friction;
- phoropter first, not software-center (it's moving to Gitea, which has no Pages).

A built site has no lenses or drafts, so nothing private gets out. After the trial
(tobralco, the cross-person trial in software-center).
