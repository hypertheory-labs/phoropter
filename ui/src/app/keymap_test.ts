import { assertEquals } from "jsr:@std/assert@^1";
import { defaults, merge, problems } from "./keymap.ts";

// genappe: no two commands collide, no key is a capital (broadcloth; it was "needs shift"), and a person's own bindings are held to
// the same rules, the bad ones dropped with a reason.

Deno.test("the defaults have no problems", () => {
  assertEquals(problems(defaults), []);
});

Deno.test("a capital is still refused, though a symbol typed with shift is a key (broadcloth)", () => {
  assertEquals(merge({ "trail.end": "^" }).dropped, []);
  const { keys, dropped } = merge({ "trail.start": "H" });
  assertEquals(keys["trail.start"], "0");
  assertEquals(dropped, ['trail.start: "H" is a capital, and the table takes none: a capital sits beside its own lowercase']);
});

Deno.test("a key another command in the scope has is refused", () => {
  const { keys, dropped } = merge({ "zoom": "j" });
  assertEquals(keys.zoom, "z");
  assertEquals(dropped.length, 1);
});

Deno.test("the same key in another scope is fine", () => {
  // h is the column to the left bare, and home after the leader.
  assertEquals(merge({ "leader.home": "j" }).dropped, []);
});

Deno.test("the leader's digits are which-key's", () => {
  assertEquals(merge({ "leader.copy": "2" }).dropped, ['leader.copy: "2" is kept for its own job']);
});

Deno.test("a good binding is kept, and a command there isn't is said", () => {
  const { keys, dropped } = merge({ "trail.start": "g", "nonsense": "q" });
  assertEquals(keys["trail.start"], "g");
  assertEquals(dropped, ["nonsense: there's no such command"]);
});

Deno.test("swapping two keys works in either order", () => {
  // Freeing a key first, then taking it.
  const { keys, dropped } = merge({ "zoom": "v", "bring": "z" });
  assertEquals([keys.zoom, keys.bring, dropped], ["v", "z", []]);
});
