---
serves: snapshots/starting-a-repository.md, snapshots/starting-a-session.md
at: bb1a26a
---

# Bringing a repository to phoropter, walked through

The long form beside `snapshots/starting-a-repository.md`, and for its last step
`snapshots/starting-a-session.md`, written as if you'd said "show me what
actually happens when someone starts using phoropter in their repository". Under each excerpt's
anchor, phoropter draws the code as it is now, and says whether it's as it was when this was taken.

## The idea, before any code

Most tools start with configuration: a file of settings you fill in before anything works.
Phoropter starts with a conversation instead. `phoropter init` writes nothing but one draft, the
repository's first plan, "How we work here", in which every convention is a decision with a
default. You read it, argue with the parts that don't fit, and your agent converts it into the
first plan. From then on, how this repository works is written down the same way everything else
is: as a plan, with reasons, that later plans can revisit.

```mermaid
flowchart LR
    A[a first commit] --> B[phoropter init]
    B --> C[the draft:<br/>How we work here]
    B --> D[the pointer,<br/>pasted by you]
    C --> E[read, annotate,<br/>convert]
    E --> F[the first plan]
    F --> G[how-we-work view<br/>housekeeping view]
    D --> H[next session:<br/>phoropter hello]
    G --> H
```

(The diagram is teaching, not a claim: each step's claim is in the code below it.)

## 1. It needs a commit first

A plan's `base:` is a commit, so phoropter reads a repository *at a commit*, and a repository with
none is refused before anything else happens:

- `main.go`
    quote: `fail(root + " has no commits yet; phoropter reads a repository at a commit")`

The view names the cost honestly: it lands on the person most bought in, who's told to commit
before they have a plan.

## 2. `phoropter init` looks before it writes

It counts two things: commits behind HEAD, and tracked files that aren't the boilerplate every
repository starts with (a README, a licence, `.gitignore`, an agent's instructions file).

- `init.go`
    quote: `func (s seen) isNew() bool { return s.commits < 5 && s.files <= 10 }`

That one line decides which of two drafts you get. A new repository's draft suggests the next plan
be how it builds, and its "Looking back" is about code that arrives without a plan (a scaffold, a
vendored file). A repository with history gets a "Looking back" about code written before plans
existed here: archaeology, offered when work touches it, never pretended after the fact.

Then it writes the draft, and only if there isn't one. A draft already up is someone's work:

- `init.go`
    quote: `return errDraftExists`

## 3. What you're told: the pointer, and where it would go

After writing, init prints what happened and the first round, step by step. The one thing you paste
anywhere is the pointer, into your agent's instructions file. Init finds which one you have and
never edits it:

- `init.go`
    quote: `for _, name := range []string{"CLAUDE.md", "AGENTS.md"} {`

The pointer itself names nothing that changes, so it can't go stale: it sends the agent to
`phoropter hello` before other work, and to `phoropter guide` for the format.

- `init.go`
    quote: `const pointer = `

The walkthrough's last step points you at your own file, the one that's yours and not the team's:

- `init.go`
    quote: `"\n4. How you like to work yourself goes in " + tilde(howIWorkPath()) + ", not here:\n" +`

## 4. `phoropter doctor`: what this machine lacks, and nothing run

On each machine, doctor says what's missing for this repository (git, the indexers its plans need)
and the command that fixes each. It runs none of them.

- `doctor.go`
    quote: `fix("install git (https://git-scm.com)")`

## 5. The draft: conventions as decisions with defaults

The template is `init.md`. Every entry is phoropter's default, and the questions under some of them
say what happens if nobody answers. Silence means proceed, so a repository that changes nothing
still gets a first plan that says, honestly, "we took the defaults". Two entries matter most for
what comes after:

- `init.md`
    quote: `## Decision: Housekeeping, on a rhythm`

Housekeeping isn't optional; the team says only how often. And the last entry asks the agent to
take the first two views when it converts:

- `init.md`
    quote: `## Decision: Converting this plan takes the first two views`

So on day one there's a how-we-work view (this plan's decisions, folded) and a housekeeping view
(watching this plan's guesses). Every later retake is read against that first take.

## 6. The next session: `phoropter hello`

From the next session on, the agent's first command is hello. It reads the site and prints four
things: how we work here, how you work, what's come due, and where it's served.

- `hello.go`
    quote: `Read it whole before other work. Its view:`
- `hello.go`
    quote: `func howIWork() string {`

How we work is the view's own words, with "read it whole before other work". How you work is your
`~/.config/phoropter/how-i-work.md`, whole, or a line saying it isn't there and that it's yours.
And what's come due is where the repository starts talking back: a draft that's up, guesses a week
past their plan, a view edited since its take, unplanned work on ground a plan is anchored at.

## What the trial didn't cover

The view's one trial was a new, empty repository with a person who already knew phoropter. A
repository with years of history going through init, and a person who's never seen phoropter, are
both untried. If you're about to try either, that's the evidence the view is asking for.
