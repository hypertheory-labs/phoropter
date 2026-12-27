import { assertEquals } from "jsr:@std/assert@^1";
import { blockOf } from "./passages.ts";

// kasuri: a passage lands after the block holding its quote, searched after its heading, or on the
// heading itself; a passage no longer there is -1.
Deno.test("a passage falls in the block holding its quote, after its heading", () => {
  const blocks = [
    { tag: "p", text: "Run hello first." },
    { tag: "h2", text: "3. What you're told" },
    { tag: "p", text: "Init finds which one you have and\nnever edits it." },
    { tag: "h2", text: "Later" },
    { tag: "p", text: "Run hello first." },
  ];
  assertEquals(blockOf(blocks, "Guide › 3. What you're told", "finds which one you have and never edits it"), 2);
  assertEquals(blockOf(blocks, "Later", "Run hello first."), 4);
  assertEquals(blockOf(blocks, undefined, "Run hello first."), 0);
  assertEquals(blockOf(blocks, "Later", undefined), 3);
  assertEquals(blockOf(blocks, "Gone", "Run hello first."), -1);
  assertEquals(blockOf(blocks, undefined, "`never` edits *it*"), 2); // the prose lost its marks; so does the quote
});
