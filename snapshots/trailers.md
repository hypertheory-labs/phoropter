---
at: 5c58159
---

# Commits that name their plan

**View (Jeff and Claude):** a commit that does a plan's work ends with a `Plan: plans/<file>.md` trailer, so history points at its reasons. Plans are the primary way to read how code changed, and commit history is their supporting evidence. The trailer is the link between them that survives two plans' work interleaving, and, if the line is kept, a squash. It's data first: one reader exists, and the rest wait until a question wants them.

**Read this when** writing a commit for planned work, when someone asks which plan a change came from, or when squashing or rebasing is on the table. Git already parses trailers: `git log --format='%(trailers:key=Plan,valueonly)'` and `git commit --trailer`.

**How sure we are:** written here since 2026-11-20 (precedents: the kernel's `Fixes:`, Gerrit's `Change-Id:`). One reader is built: when an anchored quote is gone, `affected` names the commit that removed it, with its subject and trailer (madras). The start-of-session redecorating check reads them by hand. Not built: blame with reasons (line → commit → plan, for every line the work touched), crossings (plan B's commits changing what plan A's Decision anchors, beside whether B cites A), and "what went beyond the plan" (a plan's commits against its anchors).

**Evidence wanted:** a squash merge in a real repository, to see whether the trailer survives. GitHub's squash likely buries other commits' trailers mid-message (unverified). Two branches whose plans decide opposite things at one anchor, found after the merge: an unreconciled crossing.

**What it's for:** keeping the trailers honest until their readers arrive, so the data is there when a reader is built. It graduates into the guide (beside the squash section) when the first new reader lands.

- `CLAUDE.md`
    quote: `a commit doing a plan's work ends with`
    The rule, kept as the pair's agreement.
- `internal/site/affected.go`
    quote: `the file, with that commit's subject and Plan: trailer. Facts only.`
    The one reader in code.
- `plans/2026-11-20-madras.md › The note gives the last commit the quote was found at, and the commit that removed it`
- `plans/2026-11-20-chambray.md › Following commits and blame`
    Declined for `affected`'s first version; blame with reasons is where it would come back.
- `published/guide.md › Working with plans › Squash merges and rebases`
    Says merges read best; doesn't mention the trailer yet.
- `snapshots/across-people.md`
    With a pull request, a squash breaks `head:`. The trailer is the part that could survive it.
    Against: the convention drifts when nobody reads it. On 2026-12-11 a run of plans' work (habutai, ikat, jacquard, kersey, lisle, marquisette, moire) was committed with plan names in the subjects and no trailers. Nothing noticed until this view was taken. A reader would have.
