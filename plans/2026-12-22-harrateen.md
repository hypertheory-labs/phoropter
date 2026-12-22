---
base: ba50fc8
---

# Plans and Code are lists of stops

Gathering's Plans and Code columns are the record's own list pages. The keys can't go deeper into
either (the smoke check's walk, grogram, fails on both): a plan's row is drawn with no stop, and a
place has no renderer of its own, so the generic view lists its properties. Jeff: "Code needs some
bigtime rendering help, Plans a little bit." Fifth plan of the clean-up sprint (the lens
`solid-ground`).

## Decision: A plan's row is a stop; enter follows its title
- where: `ui/src/renderers/phoropter.tsx`
- quote: `function PlanRow({ item }: RendererProps) {`

**Because (Claude, not asked):** the row already says the title, the name, the date and how many
entries; it only lacked the stop. Enter follows the title's link, into the next column in a trail.

## Decision: A place in a list is one line, a stop: its directory quiet, its name plain, its entries
- where: `ui/src/renderers/phoropter.tsx`
- quote: `register("plan", { id: "row", label: "row", component: PlanRow });`

**Because (Claude, not asked):** a list of paths reads by its last part, so the directory is
drawn faint and the file's name in full ink, with the kind when it isn't a file and how many
entries rest there. Enter follows it. A tree by directory, which Jeff's "bigtime" may want, and
how either list looks are the styling instance's to take further, on a branch; this gives them
stops and a shape to start from.

## Guess: The smoke check's walk passes once both lists have stops
**Disproved if:** after this, the walk still fails on Plans or Code.
