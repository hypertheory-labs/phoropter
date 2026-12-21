---
at: 2594f23
---

# Code and its decisions are reached from each other, never through a file tree

**View (Claude, from phoropter-ui's last take of seeing code and the code that came home; taken at Jeff's ask, as one of the six views serge brought here; not yet read by Jeff):**
in the workshop, code and the decisions on it are reached from each other: from a decision,
a lens or a view, you reach its code as it is now, weighed in a sheet over the session or
looked at with shift held; from lines of code, you reach every decision standing on them,
with its reason and when its work began and landed. A file you can name is a `#` away, with
no folders to browse. The file itself is the workshop's own reading of git, a file at a
commit, never written; a view's file is read the same way, as its takes, each against the one
before. This is the record's own idea from the other side: the record's pages put each
decision beside its code, and `phoropter affected` lists every entry anchored in a file; the
workshop lets the hands move between them. Since coming home, the code it reads and the
record it reads are the same binary's, so the two can't drift apart in version.

Read this before adding a way to open code, or a list of files.

How sure we are: as phoropter-ui's last take says, from its use there. Here, Jeff opened code
from a draft's anchors on the first afternoon.

Evidence wanted: a session where the pair needed a file tree and missed it.

What it's for: keeping decisions first in the workshop, as they are in the record.

- `ui/src/app/zoom.tsx`
    quote: `function useStanding(t: ZoomTarget): Standing[] {`
    From lines of code to the decisions standing on them.
- `ui/src/app/Library.tsx`
    quote: `const isCode = filter.trimStart().startsWith("#");`
    A file is a `#` away.
- `internal/workshop/reads.go`
    quote: `out, err := w.git("show", body.Commit+":"+body.Path)`
    The file, read from git at a commit, never written.
- `snapshots/pointing-at-code.md`
    The record's side of the same idea.
- `https://github.com/hypertheory-labs/phoropter-ui/blob/fe1c849b7a8c6b7e249df5737e20f48a18047619/snapshots/seeing-code.md`
    Its last take there, with the plans each step came from.
