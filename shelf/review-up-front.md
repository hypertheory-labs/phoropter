# Seed: code review up front, one issue as a state machine

An annotated retelling of one real issue thread (a software-center issue, 2026-12-12), with
the names changed. **SomeSrDev** maintains the repository and wrote the issue ten days earlier.
**Contributor** is a Claude Code session that had never seen the issue and was given only its
URL. (In the real thread, both posted from the same account, on another machine.) Quotes
are trimmed, with typos fixed; the full thread, and the trial's record, are in tobralco's as-built and on the issue.

The argument it illustrates: the review that changes things happens *before* the code, on
the plan. It covers what problem, against which policy, and what will be public. The
review after the code shrinks to "did it do what we agreed?" and "is the public part
right?". The thread took about an hour, much of it spent thinking about the process
rather than the change.

```
Issue (stale) ─▶ Draft ─▶ Pushback ─▶ Redraft ─▶ Annotated ─▶ Plan (intent approved)
                   ▲                     │                          │
                   └── new comment, ─────┘                Understanding stated
                       never an edit                                │
                                                                    ▼
                                         As-built ◀── Building ◀── Go
                                    (public API review,
                                     understanding rechecked)
```

---

## 0. Issue open (ten days old)

> **A vendor's point of contact can't be changed**
> It's in the requirements: whoever added the vendor can change it. An ordinary request, not
> an intent. […] one service decides on the spot, so a plain `PUT` is enough. It's also a
> chance to show what an ETag and an idempotency key are each for […]

*The issue states an intent, and fixes a design ("not an intent") in the same breath. In the
ten days since, the project's own guide has moved: "Start with an intent, and have a reason
not to." Nobody has noticed that the issue now contradicts it.*

## 1. Draft posted — Contributor

> Two things in the repository have moved since the issue was written. Its last paragraph says
> the BFF's reference to `vendors` is unused; calamanco uses it now. And `notes/guide.md` says
> "Start with an intent, and have a reason not to", and lists this change as "Yes, probably".
> So the first entry is that reason.
>
> **Decision: An ordinary request, not an intent**
> - where: `notes/guide.md › Guide › Where the line is`
> - quote: `| Change a vendor's contact | Yes, probably | Not built. […] |`
>
> **Question: Is this the change that disproves "start with an intent", or only an exception
> to it?** If unanswered: an exception, said in the row.

*It did what the issue asked for. But it led with the conflict, quoted the rule it was
arguing against, and asked a question it couldn't settle itself. Think of a bookseller
putting the book you'll want by the register: it never says "your issue is out of date",
it just puts the conflict where you can't miss it.*

*Other things the reviewer didn't have to dig for: each Decision is anchored to code by
quote or by symbol (`roslyn nuget VendorManagement . VendorManagement/Contacts#Get().`).
Each one says whose reason it is ("Jeff, in the issue", "Claude, not asked"). Each Guess
says how it would be disproved.*

**Review question at this state:** is this the right problem, in today's repository?

## 2. Pushback — SomeSrDev (26 min after the draft)

> Really great plan, especially in that it showed me that there was some time between when
> this was created and what has moved in our thinking in this project. […] I think
> side-effect producing things that don't use intents (this my Guess) will be targeted at
> *only* the BFF (auth, login, logout, […]) — this is crossing process boundaries, so I
> think intents are the way to go.

*The reviewer supplies policy, not code: a rule for where the line is, and an honest label
on it ("this my Guess"). That's the one thing only the maintainer could have supplied.*

## 3. Redraft — Contributor (7 min later, as a new comment)

> The draft again, after your comment: now an intent. The plain `PUT` is a Decline, your guess
> is a `Guess:`, and keeping personal details around has its own issue, #41.
>
> **Guess: What changes something without an intent is only ever the BFF's own business**
> **Disproved if:** a request that crosses into another service would be better without an
> intent, for a reason other than the answer coming at once.

*Three moves. The rejected design is kept as a Decline, with its reasons, so nobody
re-proposes it blind. The reviewer's hunch becomes something that can be disproved. And a
problem that belongs to another change (personal data kept in intents) gets its own issue
instead of growing this one.*

*The reviewer suggested editing the earlier comment instead. The contributor declined:
"a new comment is better". The thread is now a history of the plan.*

**Review question at this state:** does the plan now follow the policy?

## 4. Annotated — SomeSrDev (10 min)

Line-anchored notes on the draft, written in an editor and pasted as a comment:

> **L53–57** (the contact gets its own version, so unrelated events don't cause false
> "changed since you looked") — This seems really great, so great that it's something I'd
> like to keep an eye on. When you are done, can you create a lens for me pointing at the
> code related to this decision?
>
> **L71** (only yeses are remembered) — if you are able to test this, can you point me at
> the specific test for discussion?
>
> **L93–100** — I'm ok if we break this across two plans, server and client.
>
> **L110** (Which parts are yours to write?) — I don't need to write any of this. A good
> review of the public API changes when we are done is enough.

*None of the notes is about code style or naming. Each is about what the reviewer needs in
order to understand: something to watch later, one test to look at, a size limit, and the
scope of the review afterwards. The last note is the point: the reviewer has decided ahead
of time what the review after the code will cover.*

*Friction: the pasted draft had a 4-line intro, so every line number was 4 off. The quotes
still placed every note, and the contributor's fix was to post the draft exactly as the
file, with its own words in a separate comment.*

## 5. Plan committed: intent approved — Contributor (10 min)

> The draft is now a plan, with every annotation worked in:
> `plans/2026-12-12-worsted.md` (a1ea702). It's the server half: the vendors service and
> the BFF. The page and the lessons will be the next plan. Nothing is built yet.

*A link to the plan at its commit, not another pasted copy: the comment holds the
conversation, and git holds the plan. The plan lands on trunk before any code. That
landing is the first approval, the approval of intent.*

## 6. Understanding stated — SomeSrDev (7 min)

> Going to record a bit of my understanding here, and if it all looks good, let's
> implement the plan.
> - only the person who added a vendor can change the contact.
> - we are expressing this using intents.
> - this intent will be `change-contact`, with an idempotency key, the vendor's id, the
>   contact, and a version.
> - we are adding a contact version to the vendor, maybe establishing a pattern […]
> - we are using this to push towards an iteration dealing with PII in the streams.
> - most of the rest seems to be verifying previous thinking on intents. We should check
>   for drift on the guide after this.

*The reviewer states their understanding in their own words, from the plan alone, as the
condition for "go". It's a claim the contributor can correct before building, and it's
what the review after the code checks against.*

*It works in both directions. The contributor, afterwards: "having your own understanding
written out at the end made it obvious when it was time to start building." That's what
any developer wants before starting: confidence that the two of them mean the same thing.
A plain "LGTM" doesn't give that.*

## 7. Go → Building (under 40 min, to the close)

*Specs first, then the handler, the BFF and the tests: 219 of 220 pass. The one failure is
an unrelated flaky test, which became its own issue (#43) under the repository's
"fix it or throw it out" rule.*

## 8. As-built, and the close — Contributor, then SomeSrDev

> Your public API review list is at the top of the as-built. Your lens is at
> `drafts/lenses/contact-version.md`. Your check of the guide for drift is in the
> as-built's to-dos.
>
> The command's field is `ContactVersion`, not `Version`. Wolverine's `[WriteAggregate]`
> treats a `Version` on a command as the version of the whole stream. So the first run
> quietly compared the contact's version with the vendor's, which is exactly what the plan
> set out to avoid.
>
> There's a gap: a version from the future. An old version stays old forever, but one that
> hasn't happened yet becomes the right one after enough changes. It's written down in the
> as-built rather than fixed, because it's the conversation you wanted to have.

*The decision the reviewer asked to watch in state 4 is where the real trap was, and the
specs caught it. The contributor found the hole in "only yeses are remembered" without
being asked, and handed it over instead of patching it.*

*The reviewer's check of their state-6 sentences: they held, and they didn't need the diff.
Where a view was already in their head (intents), they trusted it. Where the ground was
new (the contact's version), they'd look, and at the test, not the code. Next time,
their sentences would link to snapshots.*

> this looks great. Forking to a new issue for the frontend portion of this with a draft
> plan. #42 is that hand off, and #43 is for a testing issue.

*The close is the second approval. The rest of the original issue becomes a new issue
(#42) with its own draft, based on the commit the work ended at. It opens with the
bookshop move again: "One thing moved when it became an intent, and it changes what a
lesson can show."*

---

## What moved up front

| Usually found in review after the code | Here, found at |
|---|---|
| "This contradicts how we do things now" | 1 → 2: the draft's first entry |
| "This should be two PRs" | 4: one line in a note, before any code |
| "That's a separate problem" | 3: its own issue (#41) |
| "Why didn't you do X?" | 3: X is a Decline, with its reasons |
| "What am I supposed to look at?" | 4: the reviewer named it: public API, one test, one lens |

What's left for after: did the code do what the plan said, and is the public surface right.

*Caveats: one issue, one pair. The forge was only
transport. Every step was copy and paste, and it "wasn't too bad".*

## The last state, on trunk or with a PR

What the reviewer reads is the same either way: the as-built, then their state-6 sentences
against it, then the public surface, and the diff only if they need it. Three things differ:

| | Trunk (this thread) | Pull request |
|---|---|---|
| **A "no" at the end** | The code has landed, so the fix is a new plan (or a revisit), visible in history with its reason. | It blocks the merge. The fix is more commits on the branch, which a squash erases, and the as-built has to be rewritten to match what merges. |
| **The as-built's `head:`** | Stays true. | True only with a merge commit. A squash or rebase rewrites the commit it names. Use merge commits, or set `head:` after the merge. |
| **Where the plan lands** | On trunk at state 5, before any code. | It has to be its own small merge first. If it rides in the work PR, approving intent and approving understanding fold into one click at the end, which is the review after the fact, again. And nobody working in parallel can see it, or use it as a lens. |
| **Closing the issue** | By hand, and that's the second approval. | Automatic on merge ("Closes #21"), so the close says nothing. |

Either way, make the close mean something with one closing comment: "my sentences held /
didn't, and here's what moved." That's the approval of understanding, in public, the way
state 6 put the understanding itself in public.
