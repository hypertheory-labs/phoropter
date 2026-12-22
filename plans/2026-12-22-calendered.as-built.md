---
head: f4dedcb
---

# As built: one table of panel kinds

As planned: `kindOf` and `useColumns` replace the renderer's chain of parses, `usePanelTitles`,
`useTrailSteps` and the status line's record condition. The client's type check and 33 tests
pass, and the smoke check passed all eleven addresses against the new build. No draft was up, so
the draft's columns were type-checked, not run.

## Chose: A column the table doesn't know is a record page
- where: `ui/src/renderers/session.tsx`
- quote: `function kindOf(path: string): Kind {`

**Because (Claude, not asked):** that's what the old chain fell through to, and anything the
record serves is read the same way. An `@` path the table doesn't know would be read as a page
and fail to load, visibly, which is a clearer failure than the old one.
