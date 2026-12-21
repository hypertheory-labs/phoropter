import { assertEquals } from "jsr:@std/assert@^1";
import { parseView, wordDiff } from "./viewHistory.tsx";

Deno.test("a view's file parses into its at, title, sentence, source and top-level evidence", () => {
  const v = parseView([
    "---",
    "at: abc1234",
    "---",
    "",
    "# A title",
    "",
    "**View (Jeff and Claude, from the plans):**",
    "a claim that",
    "goes on.",
    "",
    "Some prose.",
    "",
    "- `plans/x.md › An entry`",
    "    A note under it.",
    "- `src/a.ts`",
  ].join("\n"));
  assertEquals(v, {
    at: "abc1234",
    title: "A title",
    source: "Jeff and Claude, from the plans",
    sentence: "a claim that goes on.",
    evidence: ["`plans/x.md › An entry`", "`src/a.ts`"],
  });
});

Deno.test("a word diff keeps the common words and marks the rest added or gone", () => {
  const d = wordDiff("a lens is a session", "a lens lives for a session");
  assertEquals(d.map((p) => `${p.kind[0]}:${p.word}`).join(" "), "s:a s:lens g:is a:lives a:for s:a s:session");
});
