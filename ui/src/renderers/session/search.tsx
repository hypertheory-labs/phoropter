// Part of the session (bolting): the search column (tobine). `/` away from a list opens it at the
// trail's end: what the library lists, filtered as you type, each result opening to its right, so
// the root and the trail stay. The query rides in the column's path, so the address and the
// trail's copy carry it. In a session the lens is the cart: `a` brings a result into it.

import { useEffect, useRef, useState } from "react";
import { useEverything } from "../../app/Library.tsx";
import { usePageContext } from "../../app/links.tsx";
import { landSoon } from "../../app/keys.tsx";
import { OutlineRow } from "../lenses.tsx";
import { useStack } from "./panels.tsx";

export const isSearch = (path: string) => path === "@search" || path.startsWith("@search?");

/** The query a search column's path holds: `@search?q=…`. */
export const searchQuery = (path: string) => new URLSearchParams(path.split("?")[1] ?? "").get("q") ?? "";

const searchPath = (q: string) => (q ? `@search?${new URLSearchParams({ q })}` : "@search");

export function SearchColumn({ path }: { path: string }) {
  const ctx = usePageContext();
  const [stack, setStack] = useStack();
  const [q, setQ] = useState(searchQuery(path));
  const { plans, guesses, lensRows, viewRows, fileRows, focus } = useEverything(ctx.site);
  const box = useRef<HTMLInputElement>(null);
  // The address follows the query once typing pauses, keeping whatever was opened right of it.
  useEffect(() => {
    if (q === searchQuery(path)) return;
    const t = setTimeout(() => {
      const at = stack.lastIndexOf(path);
      if (at >= 0) setStack([...stack.slice(0, at), searchPath(q), ...stack.slice(at + 1)]);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (!searchQuery(path)) box.current?.focus();
  }, []);
  const words = q.trim().toLowerCase();
  // In a session the lens is already the root column; out of one, lenses are found here too.
  const all = [
    ...(focus ? [] : lensRows),
    ...viewRows,
    ...plans,
    ...plans.flatMap((p) => p.children ?? []),
    ...guesses,
    ...fileRows,
  ];
  const found = words ? all.filter((r) => `${r.label} ${r.sub}`.toLowerCase().includes(words)).slice(0, 80) : [];
  return (
    <div className="space-y-3">
      <input
        ref={box}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Enter" || e.key === "ArrowDown") {
            e.preventDefault();
            e.stopPropagation();
            box.current?.blur();
            landSoon();
          }
        }}
        placeholder="search views, plans, entries, guesses, files"
        className="w-full rounded border border-ground-line px-2 py-1 text-detail outline-none focus:border-ground-edge"
        data-search
      />
      {words && !found.length && <p className="text-detail text-ink-faint">Nothing has “{q}” in its title.</p>}
      {!words && (
        <p className="text-detail text-ink-faint">
          Type to search; enter or ↓ goes to the results, j/k move, enter opens one to the right{focus ? ", a brings it into the session" : ""}.
        </p>
      )}
      <ul className="text-detail">
        {found.map((r) => (
          <OutlineRow key={`${r.kind}:${r.path}`} to={r.path} hint={r.sub}>
            {r.label}
          </OutlineRow>
        ))}
      </ul>
    </div>
  );
}
