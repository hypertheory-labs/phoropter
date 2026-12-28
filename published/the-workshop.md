# Finding your way in the workshop

The workshop is phoropter's app, at `/s/` on whatever address `phoropter` is serving (the terminal
says where, and `phoropter ui` prints it again). The record, at `/`, is static pages you read; the
workshop is where you read them faster, gather what you find, and make the next plan. This is a tour
of it: where you start, how you move, and the keys.

## Home: four doors

With nothing chosen, home is four doors in a column down the left, and what the chosen one leads to
beside it, at full width:

1. **Read the docs**, the default: this repository's `docs/index.md` itself, as written, when there is
   one, each doc it links a line you can open. Without one, the docs listed, each with its first
   sentence, then phoropter's own guide and "What phoropter is".
2. **A new focus**: start a session by saying where you're heading.
3. **A lens**: pick up a lens that's already there.
4. **Explore**: the record's categories, with no session at all.

`j` and `k` move along the doors, `1` to `4` go straight in, and `l` or enter goes into what the
current door shows. `h` from inside comes back to the door. In a narrow window the doors are a row
above instead.

When a draft is up, or a session is under way, home is that instead.

## Reading a doc

A doc from the first door opens alone, in one pane, to read. A passage that something in the record
rests on has a quiet mark in the margin, "2 entries rest on this". Mermaid diagrams are drawn from
their source.

**Explore this doc**, or `l`, opens it on the trail instead, each passage beside what rests on it:
the plans and as-builts that say why it's true.

## The trail

Everywhere except a doc read alone and home, the workshop is a **trail** of columns. The first is the
root: a draft, a session's lens, or, when you're exploring, the record's categories (Docs, Views,
Plans, Questions, Lenses, Code and Remotes). Each column after it is what the one before it opened,
so how you got somewhere stays on the screen, and the trail is what gets handed to an agent ("copy for
agent", `space y`).

- `j` and `k` move between the stops in a column: the things a key can land on.
- `h` and `l` walk the columns.
- Enter goes deeper: what the cursor's on opens in a new column to the right.
- Backspace closes the column you're in, and further back closes everything to the right of where you
  are.
- `0` goes back to the start: the root and the first column it opened, and `$` goes to the end, the
  last column, as they do on a line in vim.

In the last column, the next one is a **preview** of what the cursor's on, so glancing at something is
just moving the cursor, and stepping into it is enter or `l`. In a column you've been in, the cursor is
where you left it. The cursor is a ring; what you followed out of a column is filled in, so the way
you went and where you are never look alike.

## Finding things

`/` finds. In a list it filters the list; anywhere else it opens the **palette**, ready to type, and
what you pick goes on the end of the trail. Start with `#` to find a file by name: there are no folders
to browse.

`s` sorts a list: each order it has, each way, then back to the order it was recorded in.

## Code and its decisions

Code is reached from the decisions on it, and the decisions from the code, never through a file
tree. From an entry, a lens item or a view, enhance (`z`) shows its code as it is now, in its file.
From lines of code, you see every decision standing on them, with its reason and when its work began
and landed. A file's text is read from git at a commit; the workshop never writes code.

## A session

A session is work heading somewhere, with a lens as its focus: the list of what you've gathered, each
with a why. `a` brings the stop you're on into the lens, from the trail or the palette. `space n`
writes a note on an item, and `space x` drops it.

A session ends one of three ways: a plan, when the code changes or use answers a guess; a view taken
or retaken, when understanding does; or nothing, the lens let go. You leave it from the status line,
where "leave" sits beside its name, or with `space l`.

When the lens is ready, a draft goes up, and the draft becomes the root while it's being shaped. The
workshop writes the draft's notes; it never writes the draft, a plan or git.

## The keys

The keyboard is vim's: in Normal mode a bare key moves, finds or adds. The **mode line** at the bottom
names two things. The **mode** is what your hands are doing: Normal, Insert (typing in a box) or
Weighing, which only means something is laid over the trail, the palette or enhance. The **work** is
what they're doing it for: a session, drafting or exploring. The place you're in decides what a key
means; the work only decides which acts exist, so a key you learn in one means the same in all of
them.

`space` is the leader. Press it and pause, and which-key shows what follows, including every button on
the stop you're on, numbered in the order it's drawn. A key presses a button that's on the screen, so
the mouse and the keys reach the same things. Nothing that loses work is a single key.

| Key | What it does |
| --- | --- |
| `j` `k` | next and previous stop |
| `h` `l` | the column to the left and right |
| enter | go deeper |
| backspace | close this column; further back, everything right of it |
| `0` | back to the start |
| `$` | to the end: the last column |
| `/` | filter this list, or open the palette |
| `s` | sort this list |
| `z` | enhance: the stop's code in its file |
| `a` | bring the stop into the session's lens |
| `space e` | the library (the palette, by its older name) |
| `space n` | a note on the current item |
| `space x` | drop the current item from the lens |
| `space y` | copy for agent |
| `space h` | home |
| `space l` | leave the session |
| `space r` | refresh |

You can rebind any of these in `~/.config/phoropter/settings.json`, under `"keys"`. A binding is held to
the same rules as the defaults, no two colliding and none a capital letter (a symbol typed with shift,
like `$`, is fine), and one that breaks them is dropped, saying why.

## Other repositories

**Remotes**, the last of the explore categories, lists other repositories' published sites: the ones
this repository adopted something from, and any you've bookmarked. A remote page opens as one more
column, at its full address, so another team's plans sit in the same trail as yours. The browser
reads them; the workshop never writes to them.
