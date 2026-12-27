// The views, read from their own pages, and which of a lens's items meet each (matelasse,
// then the by-view showboat): a view meets an item when its evidence holds the item's entry,
// or reaches a file the item's entry is anchored at, or the item is the view. One step;
// nothing inferred past what the pages say.

import { useQueries, useQuery } from "@tanstack/react-query";
import { pageQuery } from "../app/api.ts";
import { all, items, text } from "../microdata/microdata.ts";
import { type Resolved, resolvePath } from "./resolve.ts";

export interface ViewEvidence {
  /** The view's page on the site: `snapshots/lenses/`. */
  path: string;
  href: string;
  file?: string;
  title: string;
  sentence: string;
  /** Plans landed since its take, from the home page. */
  since?: string;
  /** The commit it was taken at, and the entries added since that touch it, as site paths (grenadine). */
  at?: string;
  /** The commit that last wrote the file (linsey's history starts there). */
  taken?: string;
  sinceEntries: string[];
  /** Its evidence's entries, as site paths with their fragment. */
  entries: Set<string>;
  /** The files its code evidence is at, as file pages' site paths. */
  code: Set<string>;
  /** And every file it reaches: its code, and the files its entries are anchored at. */
  files: Set<string>;
}

export function useViews(site: string): { views: ViewEvidence[]; pending: boolean } {
  const list = useQuery(pageQuery(site, "snapshots/"));
  const paths = list.data?.page.main
    ? items(list.data.page.main, "snapshot").map((v) => resolvePath("snapshots/", text(v, "url") ?? ""))
    : [];
  const pages = useQueries({ queries: paths.map((p) => pageQuery(site, p)) });
  // How far behind each is, on the views list itself (sharkskin moved it off the home).
  const since = new Map(
    (list.data?.page.main ? items(list.data.page.main, "snapshot") : []).map((
      v,
    ) => [resolvePath("snapshots/", text(v, "url") ?? ""), text(v, "sinceCount")]),
  );
  const views: ViewEvidence[] = [];
  paths.forEach((path, i) => {
    const main = pages[i]?.data?.page.main;
    if (!main) return;
    const entries = new Set<string>();
    const code = new Set<string>();
    const files = new Set<string>();
    for (const ev of items(main, "evidence")) {
      for (const a of items(ev, "anchor")) {
        const target = text(a, "target");
        if (target) entries.add(resolvePath(path, target));
        const place = text(a, "place");
        if (place) {
          code.add(resolvePath(path, place));
          files.add(resolvePath(path, place));
        }
      }
      for (const v of all(ev, "reaches")) if (v.kind === "value") files.add(resolvePath(path, v.value));
    }
    views.push({
      path,
      href: `/${path}`,
      file: text(main, "file"),
      title: text(main, "title") ?? path,
      sentence: text(main, "snapshotView") ?? "",
      since: since.get(path),
      entries,
      code,
      files,
      at: text(main, "at"),
      taken: text(main, "taken"),
      sinceEntries: all(main, "since").flatMap((v) => (v.kind === "value" ? [resolvePath(path, v.value)] : [])),
    });
  });
  return { views, pending: list.isPending || pages.some((p) => p.isPending) };
}

const fileName = (page: string) => page.replace(/^files\//, "").replace(/\/$/, "");

/**
 * Whether a view holds an item: the item is the view, or its evidence holds the item's
 * entry or names the item's file as code. That's a placement under the view.
 */
export function holds(view: ViewEvidence, r: Resolved): string[] {
  const why: string[] = [];
  if (r.kind === "view" && r.href === view.href) why.push("it's the view");
  if (r.kind === "entry" && view.entries.has(r.href.slice(1))) why.push(`holds ${r.plan}'s "${r.title}"`);
  if (r.kind === "code" && view.code.has(`files/${r.file}/`)) why.push(`holds ${r.file} as code`);
  return why;
}

/** Whether a view is only near an item: they reach the same file. A hint, never a placement. */
export function near(view: ViewEvidence, r: Resolved): string[] {
  const why: string[] = [];
  if (r.kind === "entry") for (const f of r.files) if (view.files.has(f)) why.push(`reaches ${fileName(f)}`);
  if (r.kind === "code" && view.files.has(`files/${r.file}/`)) why.push(`reaches ${r.file}`);
  return [...new Set(why)];
}

/** Why a view meets one resolved item, holding it or near it, or nothing when it doesn't. */
export function meets(view: ViewEvidence, r: Resolved): string[] {
  return [...new Set([...holds(view, r), ...near(view, r)])];
}
