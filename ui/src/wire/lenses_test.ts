import { assertEquals, assertThrows } from "jsr:@std/assert@^1";
import {
  appendTo,
  insertItem,
  itemLines,
  lensPlaces,
  lensSlug,
  newLens,
  parseLens,
  placeOf,
  proseBlocks,
  quoteFor,
  reference,
  span,
} from "./lenses.ts";
import { formatNotes, parseNotes, parseSource, quoted } from "./notes.ts";

Deno.test("an item goes after the last item and its notes, never below the closing", () => {
  const cases: [string, string][] = [
    ["# L\n\n", "# L\n\n- new\n"],
    ["# L\n\nIntro.", "# L\n\nIntro.\n\n- new\n"],
    ["# L\n\n- a\n  note\n\n  more\n\nClosing.\n", "# L\n\n- a\n  note\n\n  more\n- new\n\nClosing.\n"],
    ["# L\n\n- a\n- b\n", "# L\n\n- a\n- b\n- new\n"],
  ];
  for (const [input, want] of cases) assertEquals(insertItem(input, "- new"), want, input);
});

Deno.test("a lens's file name comes from its name", () => {
  assertEquals(lensSlug("  What if we dropped TanStack Router?  "), "what-if-we-dropped-tanstack-router");
  assertEquals(lensSlug("../../etc"), "etc");
  assertEquals(lensSlug("!!!"), "");
});

Deno.test("a reference names the entry's title as written", () => {
  const plan = "# P\n\n## Decision: Pages pass through `untouched`\n\n## Guess: Plain one\n";
  assertEquals(
    reference("plans/2026-12-13-p.md", plan, { kind: "Decision", title: "Pages pass through untouched" }),
    "plans/2026-12-13-p.md › Pages pass through `untouched`",
  );
  assertEquals(reference("plans/2026-12-13-p.md", plan), "plans/2026-12-13-p.md");
  assertThrows(() => reference("plans/x.md", plan, { kind: "Decline", title: "Plain one" }));
});

Deno.test("a reference with a backtick gets double backticks, and isn't added twice", () => {
  const ref = "plans/x.md › Into `drafts/`";
  assertEquals(span(ref), "`` plans/x.md › Into `drafts/` ``");
  const once = appendTo(newLens("Auth", "d2484b674e3f"), ref)!;
  assertEquals(once, "---\nrepository: d2484b6\n---\n\n# Auth\n\n- `` plans/x.md › Into `drafts/` ``\n");
  assertEquals(appendTo(once, ref), undefined);
});

// shalloon: one item at a time.
const handed = `# What switching would affect

Why these.

- \`plans/a.md › One\`
  the agent's note
- \`\` plans/b.md › Two \`x\` \`\`
- \`plans/a.md › One\`

Closing words.
`;

Deno.test("an item is found by its reference, and which one it is", () => {
  assertEquals(itemLines(handed, "plans/a.md › One"), [4, 6]);
  assertEquals(itemLines(handed, "plans/b.md › Two `x`"), [6, 7]);
  assertEquals(itemLines(handed, "plans/a.md › One", 1), [7, 8]);
  assertEquals(itemLines(handed, "plans/a.md › One", 2), undefined);
});

// tattersall: paragraphs, by counting.
const prose = `---
repository: 52f3fb6
---

# A lens

Why these.

Noticed: \`code\` and *more*.

- \`plans/a.md › One\`
  a note

  more note
- \`plans/b.md\`

Turned: one.

Tried: two
on two lines.
`;

Deno.test("prose is counted in the intro and the closing, around the items", () => {
  assertEquals(proseBlocks(prose).map((b) => [b.section, b.start, b.end]), [
    ["intro", 6, 7],
    ["intro", 8, 9],
    ["closing", 16, 17],
    ["closing", 18, 20],
  ]);
  assertEquals(proseBlocks("# Notes only\n\nOne.\n\nTwo.\n").map((b) => b.section), ["intro", "intro"]);
});


// cheesecloth: notes on a lens, by place.
Deno.test("a lens's places are its items and paragraphs, in order", () => {
  assertEquals(lensPlaces(prose).map((p) => p.place.kind === "item" ? `item ${p.place.nth}` : `${p.place.section} ${p.place.index}`), [
    "intro 0",
    "intro 1",
    "item 0",
    "item 0",
    "closing 0",
    "closing 1",
  ]);
});

Deno.test("a note quotes an item's line, or a paragraph, and is placed back by its quote", () => {
  const item = quoteFor(prose, { kind: "item", reference: "plans/a.md › One", nth: 0 })!;
  assertEquals(item, { line: 11, endLine: 11, quote: ["- `plans/a.md › One`"] });
  const para = quoteFor(prose, { kind: "paragraph", section: "closing", index: 1, starts: "Tried: two" })!;
  assertEquals(para, { line: 19, endLine: 20, quote: ["Tried: two", "on two lines."] });
  assertEquals(quoteFor(prose, { kind: "paragraph", section: "closing", index: 1, starts: "Turned" }), undefined);

  const f = parseNotes("");
  quoted(f, parseSource(prose), para, "Jeff", "drop this");
  quoted(f, parseSource(prose), item, "Jeff", "why this one?");
  const text = formatNotes(f);
  assertEquals(text.includes("## L11 — Jeff\n> - `plans/a.md › One`\n\nwhy this one?"), true, text);
  assertEquals(text.indexOf("L11") < text.indexOf("L19-20"), true, "in the lens's order");
  assertEquals(placeOf(prose, "Tried: two\non two lines.", 19), { kind: "paragraph", section: "closing", index: 1 });
  assertEquals(placeOf(prose, "- `plans/a.md › One`", 11), { kind: "item", reference: "plans/a.md › One", nth: 0 });
  assertEquals(placeOf(prose, "gone", 3), undefined);
});

Deno.test("a lens is parsed from its file: title, repository, prose blocks and items with their notes", () => {
  const text = [
    "---",
    "repository: 52f3fb6",
    "---",
    "",
    "# Where `code` fits",
    "",
    "Heading somewhere.",
    "Two lines.",
    "",
    "Second paragraph.",
    "",
    "- `plans/2026-12-13-chiffon.md › A title`",
    "  a note,",
    "    indented more",
    "- `snapshots/lenses.md`",
    "- `plans/2026-12-13-chiffon.md › A title`",
    "",
    "Closing words.",
    "",
  ].join("\n");
  const lens = parseLens(text);
  assertEquals(lens.title, "Where `code` fits");
  assertEquals(lens.repository, "52f3fb6");
  assertEquals(lens.intro, ["Heading somewhere.\nTwo lines.", "Second paragraph."]);
  assertEquals(lens.closing, ["Closing words."]);
  assertEquals(lens.items.map((i) => [i.reference, i.nth, i.line]), [
    ["plans/2026-12-13-chiffon.md › A title", 0, 12],
    ["snapshots/lenses.md", 0, 15],
    ["plans/2026-12-13-chiffon.md › A title", 1, 16],
  ]);
  assertEquals(lens.items[0].note, "a note,\n  indented more");
  assertEquals(lens.items[1].note, "");
});
