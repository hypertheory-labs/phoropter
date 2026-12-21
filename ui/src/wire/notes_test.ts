// The TUI's notes tests, restated (dimity), and the app's own: editing and removing.

import { assert, assertEquals } from "jsr:@std/assert@^1";
import {
  answer,
  answerLines,
  comment,
  commentOf,
  editNote,
  findEntry,
  findNote,
  findPrompt,
  formatNotes,
  parseNotes,
  parseSource,
  setAnnotates,
  sha256Hex,
} from "./notes.ts";

const draft = `---
base: f02528f
---

# Let the panel remember which corner it was in

## Decision: The panel stores its corner in localStorage
- where: \`src/panel.ts\`

**Because (Claude, not asked):** people move it out of the way and it comes back.

### Question: Should the corner be per app or \`global\`?
**If unanswered:** per app, keyed by origin.

## Decline: A drag handle
**Because (Claude, not asked):** four corners are enough.

### Select: Which corners count?
- all four
- only the bottom two

**If unanswered:** all four.
`;

// The shape annotations.nvim writes.
const nvimNotes = `# Notes on plan.draft.md
<!-- annotates: plan.draft.md sha256:000000000000 -->
<!-- Protocol: do not edit plan.draft.md while this file exists. -->

## L10

> **Because (Claude, not asked):** people move it out of the way and it comes back.

Is localStorage everywhere?

## L16-17

> ## Decline: A drag handle

Fine by me.
`;

Deno.test("the source's headings, as written", () => {
  const s = parseSource(draft);
  assertEquals([s.prompts.length, s.entries.length], [2, 2]);
  // The page renders the backticks away; the source keeps them.
  const p = findPrompt(s, "question", "Should the corner be per app or global?")!;
  assertEquals([p.text, p.line], ["Should the corner be per app or `global`?", 12]);
  assertEquals([s.entries[1].raw, s.entries[1].line], ["## Decline: A drag handle", 15]);
  assertEquals(findPrompt(s, "Select", "Which corners count?")!.options, ["all four", "only the bottom two"]);
  assertEquals(findEntry(s, "Decision", "The panel stores its corner in localStorage")?.line, 7);
});

Deno.test("a round trip keeps what it didn't write", () => {
  assertEquals(formatNotes(parseNotes(nvimNotes)), nvimNotes);
});

Deno.test("answers go in document order, and answering again replaces", () => {
  const src = parseSource(draft);
  const f = parseNotes(nvimNotes);
  const q = findPrompt(src, "Question", "Should the corner be per app or global?")!;
  answer(f, src, q, answerLines(q, { kind: "Question", text: "Per app." }));
  const sel = findPrompt(src, "Select", "Which corners count?")!;
  answer(f, src, sel, answerLines(sel, { kind: "Select", chosen: [0], note: "top two hold the browser's UI." }));
  comment(f, src, undefined, "jeff", "Small and good.");
  assertEquals(
    f.notes.map((n) => n.heading).join(" | "),
    "— jeff | L10 | Question: Should the corner be per app or `global`? | L16-17 | Select: Which corners count?",
  );
  assert(formatNotes(f).includes(
    "## Select: Which corners count?\n- [x] all four\n- [ ] only the bottom two\n\n**Note:** top two hold the browser's UI.\n",
  ));
  answer(f, src, q, answerLines(q, { kind: "skip" }));
  assertEquals(f.notes.length, 5);
  assert(formatNotes(f).includes("## Question: Should the corner be per app or `global`?\n**Skipped.**\n"));
  assert(!formatNotes(f).includes("Per app."));
});

Deno.test("a note on an entry quotes its heading", async () => {
  const src = parseSource(draft);
  const f = parseNotes("");
  comment(f, src, src.entries[1], "jeff", "Why not?");
  await setAnnotates(f, "plan.draft.md", "plan.draft.md", draft);
  const sum = (await sha256Hex(draft.replace(/\n$/, ""))).slice(0, 12);
  assertEquals(
    formatNotes(f),
    `# Notes on plan.draft.md\n<!-- annotates: plan.draft.md sha256:${sum} -->\n\n## L15 — jeff\n> ## Decline: A drag handle\n\nWhy not?\n`,
  );
});

Deno.test("a landed plan's notes name the plan, with no hash", async () => {
  const f = parseNotes("");
  comment(f, parseSource(draft), undefined, "jeff", "This matters now.");
  await setAnnotates(f, "2026-10-31-ramie.md", "plans/2026-10-31-ramie.md");
  assertEquals(
    formatNotes(f),
    "# Notes on 2026-10-31-ramie.md\n<!-- annotates: plans/2026-10-31-ramie.md -->\n\n## — jeff\n\nThis matters now.\n",
  );
});

Deno.test("a note is found by heading and quote, and edited or removed in place", () => {
  const f = parseNotes(nvimNotes);
  const i = findNote(f, "L16-17", "## Decline: A drag handle")!;
  assertEquals(i, 1);
  assertEquals(commentOf(f.notes[i]), "Fine by me.");
  editNote(f, i, "Answered further down, never mind.");
  assert(formatNotes(f).includes("## L16-17\n> ## Decline: A drag handle\n\nAnswered further down, never mind.\n"));
  f.notes.splice(findNote(f, "L10", "**Because (Claude, not asked):** people move it out of the way and it comes back.")!, 1);
  assertEquals(f.notes.map((n) => n.heading), ["L16-17"]);
  assertEquals(findNote(f, "L99", ""), undefined);
});

Deno.test("two entries alike once markdown is gone match neither", () => {
  const src = parseSource("## Decision: Use `a`\n\n## Decision: Use a\n");
  assertEquals(findEntry(src, "Decision", "Use a"), undefined);
});
