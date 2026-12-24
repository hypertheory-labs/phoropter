// Part of the session (bolting): bringing into the session. Weighing and the held look were here
// until tobine moved glancing into the trail, as the preview column.

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { pageQuery } from "../../app/api.ts";
import { useKeys } from "../../app/keys.tsx";
import { items, text } from "../../microdata/microdata.ts";
import { lensFileAt, post } from "../lenses.tsx";
import { Icon } from "../../app/Icon.tsx";
import { typingNow } from "./shared.tsx";

/** The ground, out of play while something is raised: dimmed, a little blurred and greyed. */
export function Backdrop({ onClick, passive }: { onClick?: () => void; passive?: boolean }) {
  return (
    <div
      className={`fixed inset-0 z-30 bg-stone-900/45 backdrop-blur-[2px] backdrop-grayscale-[70%] ${passive ? "pointer-events-none" : ""}`}
      onClick={onClick}
    />
  );
}

export type Bring = { plan: string; entry?: { kind: string; title: string } } | { reference: string };

/** What bringing a page (and the entry its `#hash` names) into a lens would append. */
export function bringFor(data: Awaited<ReturnType<NonNullable<ReturnType<typeof pageQuery>["queryFn"]>>> | undefined, hash?: string): Bring | undefined {
  const main = data?.page?.main;
  if (!main) return undefined;
  const kind = data.page.kind;
  const entry = hash ? items(main, "entry").find((e) => e.element.id === decodeURIComponent(hash)) : undefined;
  if (kind === "plan" || kind === "asBuilt") {
    return { plan: text(main, "file")!, entry: entry ? { kind: text(entry, "kind") ?? "", title: text(entry, "title") ?? "" } : undefined };
  }
  const file = text(main, "file");
  return file ? { reference: file } : undefined;
}

/** What bringing the thing at `path` into the session would append, and doing it: `path`'s
    own, or another's (the entry under the cursor), read when asked. */
export function useBring(site: string, path: string, focus?: string) {
  const client = useQueryClient();
  const [said, setSaid] = useState<string | undefined>();
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const bringable = (p: string) => !!focus && !p.startsWith("@") && !lensFileAt(p);
  // Nothing it can't bring is looked up, not even in the cache: a list's own data is kept under
  // keys a page's would use (`@lenses`), and read as a page it crashed (coutil's round).
  const q = useQuery({ ...pageQuery(site, bringable(page) ? page : "@nothing-to-bring"), enabled: bringable(page) });
  const main = bringable(page) ? q.data?.page?.main : undefined;
  const entry = main && hash ? items(main, "entry").find((e) => e.element.id === decodeURIComponent(hash)) : undefined;
  const bring = bringable(page) ? bringFor(q.data, hash) : undefined;
  useEffect(() => setSaid(undefined), [path]);
  const run = async (other?: string) => {
    try {
      let b = bring;
      if (other) {
        const [w, h] = other.split("#");
        const p = w.split("?")[0];
        b = bringable(p) ? bringFor(await client.fetchQuery(pageQuery(site, p)), h) : undefined;
      }
      if (!b) return setSaid("That can't be brought into a lens.");
      // Evidence picked from a view brings the view too, so it lands under it (as the library does).
      const viewToo = other && bring && q.data?.page.kind === "snapshot"
        ? await post({ action: "append", lens: { file: focus! }, ...bring })
        : undefined;
      const r = await post({ action: "append", lens: { file: focus! }, ...b });
      client.invalidateQueries({ queryKey: ["page", "local"] });
      setSaid(`${r.added ? "Brought in" : "Already in the session"}: ${r.reference}${viewToo?.added ? `, with its view ${viewToo.reference}` : ""}`);
    } catch (err) {
      setSaid((err as Error).message);
    }
  };
  return { q, main, entry, page, can: !!bring, run, said };
}

/** What the stop under the cursor, inside `within`, opens on this site: a row's own target
    (`data-opens`, tobine), else its link. */
export function cursorPath(_site: string, within = "[data-panel-current]"): string | undefined {
  const stop = document.querySelector<HTMLElement>(`${within} .key-cursor`);
  return stop ? opensOf(stop) : undefined;
}

/** What a stop opens on this site, as Enter would: its row's target, else its first link here. */
export function opensOf(stop: HTMLElement): string | undefined {
  const row = stop.querySelector<HTMLElement>("[data-opens]") ?? (stop.matches("[data-opens]") ? stop : null);
  if (row?.dataset.opens) return row.dataset.opens;
  // Only a page: a link to the workshop's own state (enhance's `/s/?…&zf=`) isn't one, and read as
  // one it was the home page, whose session drew the trail inside its own preview, without end.
  const onSite = "/s/";
  const page = Array.from(stop.querySelectorAll<HTMLAnchorElement>("a[href]"))
    .map((a) => a.getAttribute("href") ?? "")
    .find((h) => h.startsWith(onSite) && h.length > onSite.length && !h.startsWith(`${onSite}?`));
  return page?.slice(onSite.length);
}

/**
 * `a` in the panels (wadmal), as in the sheet: brings the stop under the cursor into the
 * session, or with no link of its own, the panel's page. Panel 1 is the lens already.
 */
export function BringKey({ site, path, focus }: { site: string; path: string; focus: string }) {
  const b = useBring(site, path, focus);
  const keys = useKeys();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "a" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || typingNow() || keys.libraryOpen) return;
      if (document.querySelector("[data-zoom]")) return;
      e.preventDefault();
      b.run(cursorPath(site, "[data-panel-current]"));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  if (!b.said) return null;
  return (
    <p className="fixed bottom-3 left-1/2 z-[60] -translate-x-1/2 rounded bg-white/95 px-3 py-1 font-mono text-label text-emerald-700 shadow">
      <Icon name="bring-in" className="mr-1" />{b.said}
    </p>
  );
}
