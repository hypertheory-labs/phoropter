# Reading the site, as a person or an agent

Every page says which repository and commit it was generated from. Served by
`phoropter`, the site follows HEAD as commits land. The home page opens with
`docs/index.md` up to its first heading, or the README's opening when there's none; then
"Start here", the docs in the index's order; "Decided lately", the recent plans; and every
full list with its count in one row: `plans/` lists every plan oldest first, `files/` and
`symbols/` every place plans anchor, `snapshots/` the views and how far behind each is, and
`guesses/` and `deferred/` what's open. Served, every page also links the draft when there
is one, which a built site never shows. Each place lists the plans that touch it, newest
first. The profile, at `profile/` on every site, defines every link relation and microdata
property, so an agent can read the same pages a person does.

An anchor shows what it pointed at on its own commits, so that's never lost. When a
file anchor's quote isn't in the file now, the page traces it: git's diff read forward
from the last of the plan's commits where the quote was found, following renames. The
trace says one of three things. The quote **moved**: it's in another file now, renamed
or not. Its lines were **replaced**: here are the lines that took their place, and on a
longer replacement, the one most like the quote, which is a guess. Or they were
**removed**, with the commit that removed them. The status still says `not-found`,
because the quote isn't there; the trace is what's there instead. A plan that wants
the new lines anchors them itself. Plans aren't edited to follow code.

An agent should read the HTML itself, with `curl` or anything else that doesn't convert
it. A fetch tool that turns the page into markdown keeps the words and drops the link
relations and microdata, and those are most of what a page says: every full commit, an
anchor's status, which entry answers which. Every page's header says so, because that
sentence is the one part that survives.

A built site may carry the docs' reader at `s/`, which draws the docs with a script. An agent handed
a link into it (`s/published/guide/`) gets a page that, before any script, names the record page it
draws, as `rel="canonical"` and as a plain link: fetch that one. The reader adds nothing the record
doesn't have.

The same question works without a server. `phoropter affected <file>` lists every entry
anchored in a file, symbol anchors included, which a search of `plans/` for its name
misses. `phoropter affected --since <ref>` lists the entries a change touches,
uncommitted edits included. Both print a list of references in a lens's syntax, so a
workshop can take it in as a lens, to prune, annotate and hand over.
