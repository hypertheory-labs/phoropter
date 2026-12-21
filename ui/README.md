# The workshop's client

The app phoropter serves at `/s/` (serge): React, built with Vite, run with Deno. It came
from phoropter-ui, whose repository is the archive; its record is cited from here at
`fe1c849`.

It reads the record the way any client does, through its pages, rels and microdata, and
calls the workshop's endpoints (`/api/…`, in `internal/workshop/`) with the token
phoropter puts on its page (`src/app/token.ts`).

- **Try a change:** start `phoropter` in this working tree, then `deno task dev` here, and
  open the address Vite prints. Vite serves `/s/` with hot reload and passes the record and
  `/api/` to phoropter. If phoropter isn't at `http://127.0.0.1:4173`, set `PHOROPTER` to
  where it is (`phoropter url` says). A worktree's phoropter takes the next free port, so
  each worktree tries its own change.
- **Land it:** `deno task build`, and commit `dist/` with the change. `go install` embeds
  `dist/` and runs no build, so the build is committed.
- **Check it:** `deno task check` and `deno task test`.

`src/wire/` holds the shapes the endpoints take and give, and the lens and notes parsing the
client shares with the server, which is Go now; `internal/workshop/` is the server's side.
`src/icons/LICENSE.md` is the icons' credit, and phoropter serves it at `/s/credits`.
