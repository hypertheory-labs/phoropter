import { assertEquals } from "jsr:@std/assert@^1";
import { readerDraws, reading } from "./reader.ts";

Deno.test("the reader draws the docs, and hands anything else to the record (aerophane)", () => {
  for (const p of ["", "docs/", "docs/index/", "guides/readme/", "published/guide/", "adopted/titles/", "phoropter/check/", "guide/", "about/"]) {
    assertEquals(readerDraws(p), true, p);
  }
  for (const p of ["plans/", "plans/boro/", "files/main.go/", "snapshots/", "guesses/", "draft/"]) {
    assertEquals(readerDraws(p), false, p);
  }
});

Deno.test("with no page, the client is the workshop, not the reader", () => {
  assertEquals(reading, false);
});
