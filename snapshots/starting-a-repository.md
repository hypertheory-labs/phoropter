---
at: 8359dbe
---

# Starting a repository

**View (Jeff and Claude, from one trial; retaken by Claude on 2026-12-26, when vicuna sent the pointer to `hello` and had the first plan take the first two views, and the session's start became a view of its own; retaken on 2026-12-27 for dornick, when init began pointing newcomers at `about/` and the template gained docs):** a repository starts working this way from a draft, not from configuration. `phoropter init` writes "How we work here" as the first draft: the team's conventions, each with a default, read, annotated and converted like any other plan, with how any one person likes to work left to their own `how-i-work.md`. Converting it takes the first two views, how-we-work and housekeeping, so from the first day there's a place to look and something watching the first plan's guesses. Adjusting it later is trimming sails, not rebuilding. The template also says a doc grows from a question someone asked, and asks where docs live; init still writes nothing but the draft. A new agent needs only the pointer `init` prints, which sends it to `phoropter hello`; a new person is pointed at `about/`, "What phoropter is", which every site serves; and a new machine needs only what `phoropter doctor` names. What happens every session after that is `snapshots/starting-a-session.md`; from there, the first real plan teaches more than any setup does.

**Read this when** someone wants to start using phoropter in a new repository, or asks what setting one up involves. Adopting phoropter in a repository with years of history, and joining one where it's already in use, are different facets with no view yet: no trial has been through either. It's how that has gone here, so nobody has to guess at a setup ritual.

**How sure we are:** one trial (Jeff's Windows VM, 2026-11-19), in a new, empty repository, with Copilot as the agent (it chose Claude Fable 5.5), given only `init`'s pointer. It converted "How we work here" and a pipeline test faithfully: answers folded in and attributed, an overruled Decline recorded honestly ("Copilot, then Jeff"). It left its fix to phoropter's clone uncommitted, because "that repository has its own plans". Later the same night it wrote the extension's first real plan, with four genuine Declines and an honest as-built. Its committed indexes built the site on a Mac in half a second. Two plans in, Jeff said it "seems much more entrained with the whole thing now." Several of the guesses below were answered "not tested" before the trial ran, and the trial is their evidence now, though nobody wrote it back. The trial didn't settle: a repository with years of history (the "looking back" half of `init`, never tried), a person new to phoropter (Jeff wasn't), or Claude Code as the agent.

**Evidence wanted:** a person who has never seen phoropter, starting a new repository. (A repository with years of history going through `init` is evidence for adopting, a facet of its own.) A plan whose work bears on starting a repository can say so with a Guess anchored at this file, so it shows up here as a bet on this view until a retake weighs it.

**What it's for:** confidence that a newcomer can start without a guide written for them. It graduates into a guide page once a trial with an old repository and a new person holds. It's abandoned if a newcomer needs someone beside them.

What to expect, in order:
1. **Make a first commit.** `init` refuses without one, because a plan's `base:` is a commit. The cost lands on the person most bought in, who is told to commit before they have a plan.
2. **Run `phoropter init`.** It writes the draft, prints the pointer for the agent's instructions file (it doesn't edit one), and walks through the first round, ending with where your own `how-i-work.md` goes. It tells a new repository from one with history and says which it saw.
3. **Run `phoropter doctor`** on each machine. It names what's missing and the command for each, and runs nothing.
4. **Read the draft and annotate it** in the browser at `draft/`, which the home page links. Then the agent converts it. Silence on a prompt means its default, folded into the reason and labeled as the default. Converting it takes `snapshots/how-we-work.md` and `snapshots/housekeeping.md`.
5. **The next plan says how the repository builds** (in a new repository). From then on it's ordinary work.

- `` plans/2026-11-19-muslin.md › `phoropter init` writes the first plan as a draft, on purpose ``
    The starting point: a draft, written on purpose, never configuration.
- `` plans/2026-11-19-muslin.md › `init` prints a pointer to paste, and doesn't edit `CLAUDE.md` ``
- `` plans/2026-11-19-muslin.md › `init`'s output walks the person through the first round ``
- `plans/2026-11-19-muslin.as-built.md › A first draft converted in silence is a valid first plan`
    Held, measured: every prompt dropped still built a whole plan.
- `plans/2026-11-19-muslin.as-built.md › An agent with only the pointer works as well as one with today's block`
    "Not tested" in the as-built; the trial is the evidence that it held, once, with Copilot.
- `` plans/2026-11-19-muslin.as-built.md › `init` in a repository with no commits says so, as the rest of phoropter does ``
    Against: the newcomer's first step is a commit with no plan. Jeff, 2026-12-13: "half thought out", and it felt that way at the time; the indexer friction took the attention it needed. A first plan with no `base:`, or a `phoropter new` that makes the commit, are the shapes if it moves.
- `` plans/2026-11-20-gingham.md › `init` tells a new repository from one with history, and says which it saw ``
    Came from the trial: the template assumed old code in an empty repository.
- `plans/2026-11-20-gingham.as-built.md › Nobody on a new repository annotates "Looking back" as wrong`
    Still open; the next new repository is the test.
- `plans/2026-11-19-sateen.as-built.md › A newcomer goes from the home page to the draft without the README`
- `` plans/2026-11-19-grosgrain.md › `phoropter doctor` reports, and runs nothing ``
- `plans/2026-11-19-grosgrain.as-built.md › Nobody needs the README to install the indexers`
- `plans/2026-11-19-chiffon.as-built.md › On the trial, phoropter serves, indexes and finds its server on Windows`
    Held, except that a second server taking the next port was never seen on Windows.
- `` plans/2026-11-19-tulle.as-built.md › A `go install`ed phoropter plus one more `go install` anchors Go symbols ``
    Against: right after a push, `go install …@latest` gave an older binary (Go's proxy lags), and nothing told the newcomer. `GOPROXY=direct` fixed it. Georgette's `version` makes it reportable, not visible.
- `plans/2026-11-19-dupioni.as-built.md › No anchor text can stop a build now`
    Against, then fixed: on the trial, one `where (new):` glob stopped the whole site on Windows.
- `init.md`
    The template itself.
- `` plans/2026-12-26-vicuna.md › The pointer init prints says "run `phoropter hello` first" ``
- `plans/2026-12-26-vicuna.md › Converting the first plan takes the first two views: how-we-work and housekeeping`
    A place to look from the first day; the first take is the baseline every later one is read against.
- `plans/2026-12-26-vicuna.md › init's draft speaks to a team, and its questions about one person go to how-i-work`
    Repositories that already have a first plan weren't retrofitted.
- `plans/2026-12-27-dornick.md › The first plan's template says a doc grows from a question someone asked`
- `plans/2026-12-27-dornick.md › Init's printout points anyone new at it, and stops naming the retired terminal reader`
- `snapshots/starting-a-session.md`
    What happens every session after setup, a facet of its own since this take.
