---
at: 7b0ae2a
---

# A change across people

**View (Jeff and Claude, from one trial; retaken by Claude in samite, saying nothing moved):** when the person who does the work isn't the person who approves it, the review happens on the draft, before any code. The contributor posts each version of the draft whole, and the reviewer annotates and pushes back on it. The plan lands on trunk first, which approves the intent. The reviewer then writes their own understanding on the thread, and that is the signal to build. The as-built comes back, and closing the issue approves the understanding. Nothing needs building for this: a forge's issue comments carry it, and the reviewer never reads the diff, only the test for whatever is genuinely new.

**Read this when** a change involves another contributor, an issue someone else will pick up, a pull request, reviewing before the code instead of after, or handing work to another agent. It's how that has gone here, so nobody has to invent a process.

**How sure we are:** one trial (tobralco, software-center's #21, 2026-12-12, about an hour of the reviewer's time). Both of its guesses held, once. Treat each step as something that worked one time, not a rule. Nothing since has been a second trial: the seven entries that reached this view since its take moved the guide it cites and answered a guess about adopting it, and none changed how a change crosses people. The trial didn't settle whether it holds with a pull request rather than trunk, with a reviewer who isn't the project's lead, or with a forge where the two sides aren't one account.

**What it's for:** confidence that review can move up front. It graduates into a doc, titled as the situation it answers, once more trials hold. It's abandoned if one shows the reviewer still needed the diff.

**What to do, in order** (the numbers are the retelling's states):
1. **The contributor drafts in the open (state 1).** The draft's first entry puts what the issue got wrong where the reviewer can't miss it: quote the earlier thinking and argue with it, rather than saying "this issue is stale".
2. **Each version goes in a new comment (state 3)**, posted exactly as the file, with the contributor's own words in a separate comment. Notes are placed by their quotes. Line numbers drift once anything sits above the draft.
3. **The reviewer annotates (state 4).** Their notes tend to be about understanding the feature in this app, not about consistency with earlier work. That's the point: views hold the earlier work.
4. **The plan is committed and linked at its commit (state 5).** That's the first approval: intent. Anything the reviewer said is "another thing" becomes its own issue, not scope.
5. **The reviewer states their understanding on the thread (state 6).** A few sentences, as the condition for "go". It's a claim the contributor can still correct, and it tells both sides when to start.
6. **The work lands, then the as-built (states 7–8).** Its top lists everything public that changed, so the reviewer knows what to look at. Gaps the contributor found are handed over in the as-built, not decided.
7. **The reviewer closes the issue (state 8).** That's the second approval: understanding. Leftover work goes to new issues.

With a pull request instead of trunk, the plan needs its own earlier merge, a squash or rebase breaks the as-built's `head:`, and "Closes #N" makes the close meaningless, so say the approval in a comment.

- `plans/2026-12-12-tobralco.md › A fresh session in software-center does the work; Jeff only reads and answers`
    The trial's setup: a contributor the reviewer never steered.
- `plans/2026-12-12-tobralco.as-built.md › Jeff's sentences came after the draft was agreed, and went on the issue`
    Step 5, and why it comes after the draft is agreed, not before.
- `plans/2026-12-12-tobralco.as-built.md › The thread ran on public GitHub, from another machine, not on a private Gitea`
    Hand-copying notes through a forge, and what it cost.
    Against: "nothing needs building" held only because notes are placed by their quotes. The copy broke the line numbers and the notes header. A second trial with more notes might say otherwise.
- `plans/2026-12-12-tobralco.as-built.md › From the draft alone, Jeff can say what the change will do, and his sentences still hold after it lands`
    The first affidavit: understanding from the plan held after the work.
- `plans/2026-12-12-tobralco.as-built.md › Jeff's time goes to questions on the draft, not to reading the PR`
    The second: no diff read.
- `published/guide.md › Working with plans › Drafts (optional)`
    The draft and its notes, which this carries across a forge.
- `published/guide.md › Working with plans › Squash merges and rebases`
    Why a pull request needs care with `head:`.
- `shelf/review-up-front.md › The last state, on trunk or with a PR`
    Trunk against a pull request, side by side. The whole retelling, state by state, is this file.
