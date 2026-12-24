// Sorting the record's lists (chambord): each list offers the orders that make sense for its rows,
// each either way, and the one chosen is kept per list in the settings file's "sort". With none
// chosen, a list keeps the record's own order. Stable, so rows that tie keep the record's order.

import { type Item, items, text } from "../microdata/microdata.ts";
import { useSaveSettings, useSettings } from "./api.ts";

export interface Order {
  id: string;
  /** How it reads: "date", "name". */
  label: string;
  /** What each way says, ascending then descending. */
  ways: [string, string];
  key: (row: Item) => string | number;
}

const num = (s?: string) => Number(s ?? "") || 0;
const guessed = (row: Item) => {
  const e = items(row, "event").find((ev) => text(ev, "kind") === "guessed");
  return (e && text(e, "date")) ?? "";
};

const date: Order = { id: "date", label: "date", ways: ["oldest first", "newest first"], key: (r) => text(r, "date") ?? "" };
const title: Order = { id: "title", label: "title", ways: ["a to z", "z to a"], key: (r) => (text(r, "title") ?? "").toLowerCase() };
const name: Order = { id: "name", label: "name", ways: ["a to z", "z to a"], key: (r) => (text(r, "name") ?? "").toLowerCase() };
const path: Order = { id: "path", label: "path", ways: ["a to z", "z to a"], key: (r) => (text(r, "name") ?? text(r, "file") ?? "").toLowerCase() };
const entries: Order = { id: "entries", label: "entries", ways: ["fewest first", "most first"], key: (r) => num(text(r, "entryCount")) };

/** Each of the record's lists, by the key its order is kept under, with the orders it offers. */
export const listOrders: Record<string, Order[]> = {
  plans: [date, name, title],
  guesses: [{ ...date, key: guessed }, { id: "standing", label: "standing", ways: ["a to z", "z to a"], key: (r) => text(r, "verdict") ?? "open" }],
  files: [path, entries],
  symbols: [path, entries],
  published: [title],
  adopted: [title],
};

/** The key a list's order is kept under, from its page's path: `plans/` is "plans". */
export function listKey(page: string): string | undefined {
  const k = /^([a-z]+)\/$/.exec(page.split("#")[0].split("?")[0])?.[1];
  return k && listOrders[k] ? k : undefined;
}

/** An order as kept: "date-desc". */
export function parseOrder(kept: string | undefined): { id: string; desc: boolean } | undefined {
  const m = kept && /^([a-z]+)-(asc|desc)$/.exec(kept);
  return m ? { id: m[1], desc: m[2] === "desc" } : undefined;
}

/** The rows in the kept order, or as they were when there's none (or it's not one this list has). */
export function sortRows<T>(rows: T[], itemOf: (row: T) => Item, list: string | undefined, kept: string | undefined): T[] {
  const o = parseOrder(kept);
  const order = list && o ? listOrders[list]?.find((x) => x.id === o.id) : undefined;
  if (!order) return rows;
  const up = rows.map((r, i) => ({ r, i, k: order.key(itemOf(r)) })).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i));
  const sorted = up.map((x) => x.r);
  return o!.desc ? sorted.reverse() : sorted;
}

/** What an order says, for the status line and gathering's row: "by date, newest first". */
export function describe(list: string, kept: string | undefined): string | undefined {
  const o = parseOrder(kept);
  const order = o && listOrders[list]?.find((x) => x.id === o.id);
  return order ? `by ${order.label}, ${order.ways[o!.desc ? 1 : 0]}` : undefined;
}

/** `s`: the next order, each way in turn, then back to the record's own. */
export function nextOrder(list: string, kept: string | undefined): string | undefined {
  const all = (listOrders[list] ?? []).flatMap((o) => [`${o.id}-asc`, `${o.id}-desc`]);
  const at = kept ? all.indexOf(kept) : -1;
  return at + 1 < all.length ? all[at + 1] : undefined;
}

/** A click on an order: that order, ascending, or the other way when it's already the one. */
export function clickOrder(id: string, kept: string | undefined): string {
  const o = parseOrder(kept);
  return o?.id === id && !o.desc ? `${id}-desc` : `${id}-asc`;
}

/** A list's kept order, and setting it, in the settings file (chambord). */
export function useSort(list: string | undefined): [string | undefined, (next: string | undefined) => void] {
  const settings = useSettings();
  const save = useSaveSettings();
  const kept = list ? settings.data?.sort?.[list] : undefined;
  return [kept, (next) => list && save.mutate({ sort: { ...(settings.data?.sort ?? {}), [list]: next ?? "" } })];
}
