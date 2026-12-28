# The workshop's client (`ui/`)

You're working on the workshop phoropter serves at `/s/`: React, Vite, Deno. The root
`CLAUDE.md` holds for the whole repository; this file is what matters when your work is only
here. `README.md` beside this file says how to run it (`deno task dev` in front of a running
`phoropter`).

- **Stay in `ui/`.** The Go code (`main.go`, `internal/`) is someone else's work. If the client
  needs something from the server, open an issue on hypertheory-labs/phoropter naming the view
  or file it's about, and carry on without it.
- **Read these first**, from the repository's root: the views `snapshots/workshop.md` and
  `snapshots/writing.md`, and the doc `docs/the-workshop.md`, which is the tour and the keys. A
  change that contradicts a view is a decision, not styling; one that changes what the doc says
  changes the doc in the same work.
- **When it needs a plan.** Colour, spacing, type and wording are free: commit them. A plan is
  needed when a change alters what something says or shows, which key does what, or something a
  view claims: every button on a stop has a key; icons come from one set (Lucide), named for
  what they mean, and a new one is added to `src/icons/LICENSE.md`'s list of what changed; the
  record never links into `/s/`, and the client reads the record only through its pages, rels
  and microdata. `phoropter guide` prints the plan format; `phoropter check` checks one. A plan's name
  must be new here, in the fixtures and in the archive. From the repository's root, `ls plans
  ../software-center/plans ../help-desk/plans | grep -- -<name>\.` should print nothing, and
  neither should phoropter-ui's plans at `fe1c849`
  (`gh api repos/hypertheory-labs/phoropter-ui/contents/plans?ref=fe1c849`). ninon was used twice,
  and moleskin, already software-center's, became kantha on the way in.
- **Work on a branch,** and don't commit `dist/`. Build it to try your change (`deno task
  build`, then `go build -o bin/phoropter .` at the root), but leave it out of your commits: it
  changes with every client change and would conflict on every merge. It's rebuilt on main after
  the merge.
- **Before committing:** `deno task check`, `deno task test`, and with a `phoropter` running,
  `deno task smoke <its url>`, which opens the main addresses headless and fails on a thrown
  error (crash) and walks the trail by keys (grogram). A gap worth knowing: the status
  line's buttons have no keys yet. A change to how docs are drawn also runs `deno task
  smoke:reader ..`: the same client is the docs' reader on a built site (aerophane), with no
  token and no `/api/`, and anything that calls `/api/` checks `reading` from `src/app/reader.ts`.
- **Stops and keys.** Anything `j`/`k` should land on spreads `asStop` from `src/app/stops.ts`,
  and the button a key presses spreads `act("open")` (or zoom, note, drop, copy, lens, cancel).
  Keys come from the table in `src/app/keymap.ts`; a new key is a command there, and its test
  says whether it collides. Anything that opens a column spreads `went(...)` when it's the one
  that opened the next (perse), and the smoke check walks where the cursor lands.
- **Colours and sizes come from `src/tokens.css`,** named for their job: the ground's (`ground-*`),
  the text's (`ink`, `ink-soft`, `ink-faint`), five sizes (`text-title` to `text-label`), reading
  text (`reading`), the labels' (`mark-*`, through `kindLook` in `src/renderers/marks.tsx`), and code's
  (`code-*`, through `src/app/highlight.tsx`: comments, strings and keywords, nothing else).
  Use those, not Tailwind's `stone` text or `text-xs`. Surfaces, borders, links, and the amber,
  rose and violet boxes haven't moved yet. Colour never carries a meaning alone, and check both
  themes.
