# How do I write a doc, and ground it?

A doc is product: it holds no anchors, so it reads, copies and publishes on its own, and it can say
anything. The record keeps it honest from outside, with a plan whose entries anchor at its passages and
at what makes each true. [The guide](guide.md) says what that promises, under "Docs". This is how to
do it, in the order the work goes, with phoropter's own glossary as the example: samite made it from a
view that had outgrown being one.

## 1. Start from a question

A doc usually grows from something someone asked that nothing here answered. When the plan that
answers it is being written, it can write the doc too, so the docs grow from what people actually
needed. Phoropter's words were asked about twice in a day, which is how the words view started, and
why samite made it a doc.

## 2. Decide where it lives, and what it's called

- **`docs/`**, for this repository's readers. One markdown file per doc.
- **`published/`**, if other repositories should be able to take it: a promise, kept readable, not
  renamed at will ([How do we share a document with another repository?](sharing-a-document.md)).
  Phoropter's own docs on working this way are here, and every site carries them.

Title a how-to as the question it answers ("How do we request a token?"), so someone with the question
finds it by its title. A reference or an explanation can be called whatever reads best: "Phoropter's
words".

## 3. Write the plan

An entry with `where (new): docs/<name>.md` says the work makes it, and its reason says what it covers
and for whom. When the doc replaces a view, the entry also anchors at the view, says why it's settled
enough to teach, and the work deletes the view in the same commit as it writes the doc, so the view's
history ends saying where it went. Samite's words entry anchored at `snapshots/words.md` and named
`docs/words.md` as new. (It's `published/words.md` now: damassin moved phoropter's docs there, in a
commit of its own, so the anchors grounding them followed.)

Commit the plan before the doc, as with any plan.

## 4. Write the doc

As the plan's work, for whoever will read it. Check each claim against the code as you go; a doc made
from a view or from memory carries what's out of date along with it. Samite found the words view
still describing "the look", three doors and the library as the way to find things, all gone or
changed, and wrote what was true.

- **Headings** make passages easy to anchor and give the page its "on this page".
- **Links to other docs** are relative links to the files (`[Serving](serving.md)`), which work on a
  forge; the site sends each to its page.
- **Diagrams** are written as their source, mermaid in a fenced block, with a sentence before it saying
  what it shows. The workshop draws it, and the record shows the source, which an agent reads as text.

## 5. Ground it, passage by passage, in the as-built

When the doc has landed, the as-built anchors each passage that claims something at what makes it
true: a heading path to the section, a quote for the sentence, then the code or the earlier decision. One of samite's, as it wrote it:

```markdown
## Chose: The words doc, the two sides and a plan
- where: `docs/words.md › The two sides`
- quote: `The two uses of "record" agree`
- where: `plans/2026-12-20-bombazine.md › A premise: product and record`
```

Copy each quote from the doc itself, and run `phoropter check` on the as-built until every anchor
resolves ([What do check's messages mean?](check.md)). The as-built also says what the doc claims
beyond its ground: more than the plan said, unsupported, contradicted, or rhetoric kept on purpose. A
passage that teaches rather than claims ("Read this when…") needs nothing.

## 6. Place it

If the repository has a `docs/index.md`, link the new doc there, under the heading it belongs with:
that sets its place everywhere docs are listed, and the doc before and after it. If it has none, the
doc is listed by its title.

## Afterwards

The doc moves with what it rests on. When code it rests on changes, `phoropter affected` names the
passage. When the doc changes without a plan, `phoropter hello` lists it as redecorating, which is fine
for a clearer sentence and worth a look if it now claims something else. A change to what it claims is
a decision, so it's a plan, usually a revisit of the one it was written after.
