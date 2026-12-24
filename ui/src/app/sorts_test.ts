import { assertEquals } from "jsr:@std/assert@^1";
import { DOMParser as LinkeDOMParser } from "npm:linkedom@0.18.15";
import { type Item, items, text } from "../microdata/microdata.ts";
import { parsePage } from "../substrate/page.ts";
import { clickOrder, describe, listKey, nextOrder, sortRows } from "./sorts.ts";

// chambord: the record's lists sort by what each offers, either way, stably; none chosen, as recorded.

const page = parsePage(Deno.readTextFileSync(new URL("../../testdata/software-center/plans.html", import.meta.url)), new LinkeDOMParser() as unknown as DOMParser);
const plans: Item[] = items(page.main!, "plan");
const names = (rows: Item[]) => rows.map((r) => text(r, "name"));

Deno.test("a list's key comes from its page's path", () => {
  assertEquals([listKey("plans/"), listKey("files/"), listKey("plans/gimlet/"), listKey("@views")], ["plans", "files", undefined, undefined]);
});

Deno.test("no order kept, or one the list doesn't have: as recorded", () => {
  assertEquals(names(sortRows(plans, (r) => r, "plans", undefined)), names(plans));
  assertEquals(names(sortRows(plans, (r) => r, "plans", "entries-desc")), names(plans));
});

Deno.test("by date, newest first, is the record's order reversed when dates are in order", () => {
  const dates = sortRows(plans, (r) => r, "plans", "date-desc").map((r) => text(r, "date")!);
  assertEquals(dates, [...dates].sort().reverse());
});

Deno.test("by name, a to z", () => {
  const got = names(sortRows(plans, (r) => r, "plans", "name-asc"));
  assertEquals(got, [...got].sort());
});

Deno.test("s cycles each order each way, then back to the record's", () => {
  assertEquals([nextOrder("plans", undefined), nextOrder("plans", "date-asc"), nextOrder("plans", "title-desc")], ["date-asc", "date-desc", undefined]);
});

Deno.test("a click picks an order ascending, and flips it when it's already the one", () => {
  assertEquals([clickOrder("date", undefined), clickOrder("date", "date-asc"), clickOrder("date", "date-desc"), clickOrder("name", "date-asc")], ["date-asc", "date-desc", "date-asc", "name-asc"]);
});

Deno.test("an order says itself", () => {
  assertEquals([describe("plans", "date-desc"), describe("files", "entries-desc"), describe("plans", undefined)], ["by date, newest first", "by entries, most first", undefined]);
});
