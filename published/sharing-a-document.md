# How do we share a document with another repository?

Two ways, and the first question is which. **Cite it** when an idea of theirs informs a decision of
yours: an entry names their page at a commit, with `- cites:`, and nothing is copied. **Adopt it**
when you'll rely on it: you keep a copy, pinned at the commit you took it from, and a view of your
own says how you stand to it. A wire contract (the messages one service sends another) is always
adopted; a pattern you'll implement again yourself usually is too.

What each promises is in [the guide](guide.md), under "Published documents". This is how to do it,
both sides, with the one it's been done for: the help desk taking the software center's
`titles.md`, the contract for the messages it sends about each piece of software.

## On the publisher's side

1. **Move it into `published/`, in a commit with nothing else in it.** Before, it could be renamed
   at will; now it's a promise, and a commit of its own makes that plain in review and lets git see a
   rename, so the plans that explain it stay on its page. The software center's was
   `published/titles.md`.
2. **Keep its links inside `published/`.** Someone else's copy can't follow a link to your `docs/` or
   your code. `phoropter check published/titles.md` says if one leaves; a link out to the web is
   fine.
3. **Take a view facing it.** What it promises, with the clauses and the code that keeps them as
   evidence. The software center's `snapshots/titles.md` says: one message per title, on
   `software-center.titles.{id}`, the latest kept, in the shape the document gives. That view is what
   a release retakes: when the document changes, the retake says what's promised now and what moved.
4. **Publish the site**, or keep the repository readable. A document isn't shared until someone
   outside can fetch it. Its page on the site shows what rests on it, the views facing it, its bytes
   beside the page, and its raw address at the site's commit.

## On the adopter's side

1. **Adopt it from its page.** `phoropter adopt https://hypertheory-labs.github.io/software-center/published/titles/`
   copies it into `adopted/titles.md` from the commit the publisher's site was built at, and adds a
   line to `adopted/sources.md`:

   ```
   - `titles.md`: from https://hypertheory-labs.github.io/software-center/published/titles/, at https://raw.githubusercontent.com/hypertheory-labs/software-center/00cb478…/published/titles.md
   ```

   The commit is the version. If two copies would share a name, give it one: `phoropter adopt <page>
   <name>`.
2. **Commit the copy with the plan that says why you're taking it.** The help desk's was zephyr, which
   also moved it off its old tool. Nothing goes in `adopted/` but the copies and `sources.md`.
3. **Take a view of the copy.** What you rely on, your code beside their clauses. The help desk's
   `snapshots/software-center.md` says it knows the software center only through what it publishes,
   that `titles.md` is a wire contract it relies on closely, and which clauses its code reads.
4. **Take an idea, not all of it, with a Decline.** A Decline anchored at a clause in your copy says
   which part you don't follow, and why.

Don't edit a copy. If you need it to say something else, it's yours now: move it out of `adopted/`,
in a plan, and cite where it came from.

## Later

**Ask whether it's moved.** `phoropter adopt --check` asks each copy's publisher whether its
document has changed since your commit, and writes nothing. It reaches outside the repository, so it
runs only when you run it.

**Update in a plan, once both views hold.** The publisher retakes its view when it changes the
document; you read that, retake yours against the new version, and if your view still holds, run
`phoropter adopt` on the same page again to update the copy, in a plan. If it doesn't hold, your view
says so, and that's the incompatibility, written down where anyone can read it.

**Delete a copy nothing grounds.** If no plan, view or code of yours rests on it, you don't need it.

## Citing, the lighter way

An entry can point at another repository's page without copying anything:

```markdown
## Decision: We let people ask, not command
- cites: `https://hypertheory-labs.github.io/software-center/published/intent/` at `00cb478`
```

A citation names a commit, in the address or after it, so the page it means can't change under you.
Phoropter never fetches it, so it never says whether it's still there; it's testimony of what you read
when you decided. Any page can be cited, a view most of all, since a view can't be published: its
evidence is its own repository's plans and code.
