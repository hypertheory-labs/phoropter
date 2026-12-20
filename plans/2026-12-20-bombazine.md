---
base: d569536
---

# Product and record: what a repository holds, what it promises, and what it takes from others

Jeff and Claude spent 2026-12-20 on a question Jeff has carried for a year, here and in
norn: one repository taking on what another wrote. Today that's software-center and
help-desk sharing `titles.md`, `issues.md` and `intent.md` through norn's
`.norn/published/` and `.norn/externals/`. Norn stays inspiration (2026-12-13), and this
becomes phoropter's.

This plan writes no code. It sets the words and the ground that the code plans after it
are built against: two premises, and the guide sections that say what product, record,
publishing and adopting mean. Barathea is the precedent, a premise and its guide in one
plan. The working notes are a lens of Claude's, `drafts/lenses/adopting-and-publishing.md`,
which the last of these plans' as-builts deletes.

The plans after this one, in order: a `published/` folder and how a site lists what it
offers; adopting a copy, with our view of it beside it; an org repository holding
phoropter's guide, profile and `drafts/` contract, with a format version, which phoropter
and phoropter-ui adopt; citing another site's page; and software-center and help-desk
moving off `.norn/`, each in a plan of its own.

## Decision: A premise: product and record
- where: `premises.md`
- quote: `- **Phoropter is the record; the workshop is elsewhere.**`

**Because (Jeff and Claude):** these are the words the rest needs, and Jeff liked them.
Code is product, and so are guides and published documents: what the work makes, which
knows nothing of the plans. Plans, as-builts and views are record: why the product is
the way it is. Record grounds product, by anchoring at it. Product holds no anchors, so
it can be read, copied or fetched on its own and nothing in it dangles. The premise goes
just before barathea's, which it sharpens: barathea put the line between the record and
the workshop, and this one puts it between the record and what the record is about.

## Decision: A premise: phoropter reaches outside the repository only when someone runs it to
- where: `premises.md`
- where: `snapshots/writing.md`

**Because (Claude, the writing view's rule turned outward; Jeff agreed the shape):**
phoropter has never read anything outside the repository, and adopting needs it to:
copying a document in, and asking whether its source has moved. Both happen only when
someone runs a command to do them. Serving and building never touch the network, so the
site at a commit always builds the same. "Your copy is behind" is a finding to weigh,
never a gate, and nothing keeps state between runs.

## Decision: The guide gets a section, "Product and record", before Views and Snapshots
- where: `guide.md › Working with plans › Snapshots`
- quote: `Plans say what was decided, one change at a time, and nobody reads them as a list.`

**Because (Jeff and Claude):** "the guide must be very clear on" three lines (Jeff):

- `guides/`: product, for us.
- `published/`: product, promised to others.
- `snapshots/`: record, visible to anyone, promised to nobody.

The section says grounding goes inward and never outward. Plans, as-builts, views and
guides hold still, so they can be anchored at. Lenses, issues and conversations point in
by an entry or by a view at a commit, and nothing in the record points back at them. A
lens is ephemeral for that reason, and an issue is a lens for a wider audience: one that
names the view it's about, at a commit, can be read against everything that's landed
since. The section goes before Views (mohair's pointer) and Snapshots because a reader needs these words before views,
guides or publishing make sense.

## Decision: The guide gets a section on publishing and adopting documents, after Guides
- where: `guide.md › Working with plans › Guides`
- quote: `A guide is how we do something here, in the present tense, for whoever reads it`

**Because (Jeff and Claude):** it states what the code plans after this one will build.
The section covers:

- **Inspiration and canon.** Inspiration is a citation: another site's page and the commit
  it was built at, and nothing copied. Any page can be inspiration, a view most of all.
  Canon is a product brought in whole, read-only, with a view of ours beside it saying
  how we stand toward it ("we follow it, except rotation").
- **What can be published.** Only product can be canon, because only product stands
  without the record behind it. A view can't be published. It graduates into a document
  that can, the way views already graduate into guides. `intent.md` is a view that
  graduated, rewritten for someone else.
- **Two kinds of canon.** A wire contract (`titles.md`) is a promise between running
  systems, and our quotes of its clauses say what we rely on. A pattern (`intent.md`) is a
  guide written for others: we implement it again ourselves, and nothing runs between us.
- **Two views facing each other.** The publisher holds a view of what it promises, and
  the consumer a view of what it relies on. Each repository retakes its own. A release is
  the commit that changes a published document plus the retake. Compatibility is both
  views retaken: if both hold, the consumer updates its copy in a plan. If not, a view
  says so: "phoropter-ui@latest doesn't support phoropter@latest" is legible, and nothing
  enforces it.
- **A lockfile for ideas, not packages.** A repository's version is its own commit plus
  the list of what it adopted, source and commit each. A copy nothing in our record or
  product grounds isn't needed: delete it.
- **What's borrowed from norn,** restated: publishing changes a document's kind, and it
  moves into place in one commit. Record what you can verify: the resolved source and the
  publisher's own version, never a hash we compute. Published isn't done until an outside
  reader can fetch it.

It's called "Published documents" (Claude, unanswered, so its fallback): the guide already
has "Publishing the site" (gauze), and "publishing" alone would mean two things.

## Decision: The guide says the far end is reachable, and not built
- where: `guide.md › Working with plans › Guides`

**Because (Jeff, then Claude):** "if we knew all the places algorithm X was implemented,
how many centralized services that provide X could we eliminate?" Starting there needs a
registry nobody keeps current. Building toward it means repositories recording what they
adopted for their own reasons, so the far end becomes a fold over sites. One paragraph
says so, so that a later plan that adds a central list inside phoropter knows what it's
undoing. An organization's registry is one more site, with no code, that publishes
patterns and contracts.

## Decision: The org repository comes third, after `published/` and adopting, and not in this plan
- where: `guide.md › Working with plans › Guides`

**Because (Claude; Jeff left it to Claude, "whatever way forward gives you the most
confidence"):** Jeff finds an org repository compelling. It would hold the guide, the
profile and the `drafts/` contract, with phoropter and phoropter-ui each adopting them,
under hypertheory-labs for now, since the GitHub org "phoropter" is taken. Jeff doesn't
want to take this to phoropter-ui until it exists, so it moves ahead of citing another
site and of software-center and help-desk. It can't come sooner: it needs `published/`
to say what it holds, and adopting to bring the documents back, and phoropter adopting its
own guide is the test of adopting. It moves the spec out of the binary, and phoropter
becomes its reference implementation. Naming and creating the repository is Jeff's step.
This plan's guide text names no location for originals, so nothing here has to change
when it moves.

## Decline: A registry or central list of adoptions in phoropter
**Because (Jeff and Claude):** it's the one thing that would close the door on the far
end, and it turns legibility into a cop. Each site says what it adopted, and a reader
folds them together.

## Guess: The code plans after this one need no change to these words
- where: `guide.md › Working with plans › Guides`

**Disproved if:** citing, publishing or adopting, as built, needs the guide sections or
the premises revised before the last of those plans lands.
