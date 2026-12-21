// A lens's references, resolved by following phoropter's links (matelasse): from the plans
// list to a plan's page to the entry by its title; from the views list to a view; a file
// by its path. Never an address built from a reference. The record is read as a client;
// what doesn't resolve is said, never hidden.

import { useQueries, useQuery } from "@tanstack/react-query";
import { pageQuery } from "../app/api.ts";
import { type Item, items, text } from "../microdata/microdata.ts";

export type Resolved =
  | {
    kind: "entry";
    /** The entry's address on the site, from its root: `/plans/cambric/#an-entry`. */
    href: string;
    entryKind: string;
    title: string;
    /** Its plan, as the plans list names it: "cambric", or "cambric's as-built". */
    plan: string;
    open: boolean;
    entry: Item;
    /** The files its anchors are at, as site paths: `files/server/notes.ts/`. */
    files: string[];
  }
  | { kind: "plan"; href: string; title: string; plan: string }
  | { kind: "view"; href: string; title: string; sentence: string }
  | { kind: "code"; file: string }
  | { kind: "web"; href: string }
  | { kind: "pending" }
  | { kind: "problem"; problem: string };

/** A path on the site, from an href on the page at `base`. */
export const resolvePath = (base: string, href: string) => {
  const u = new URL(href, `http://x/${base}`);
  return u.pathname.slice(1) + u.hash;
};

/** A heading as written and a title as shown, compared without markup. */
const norm = (s: string) => s.replace(/\\(.)/g, "$1").replace(/[`*_]+/g, "").replace(/\s+/g, " ").trim();

const planRef = /^plans\/(\d{4}-\d{2}-\d{2})-([^/]+?)(\.as-built)?\.md(?: › (.+))?$/;
const viewRef = /^snapshots\/[^/]+\.md$/;
const codeRef = /^[\w.@-]+(\/[\w.@-]+)*\.[\w-]+$|^[\w.@-]+(\/[\w.@-]+)+$/;

/** Every reference of a lens, resolved, by its text. */
export function useResolution(site: string, refs: string[]): Map<string, Resolved> {
  const wantsPlans = refs.some((r) => planRef.test(r));
  const wantsViews = refs.some((r) => viewRef.test(r));
  const plansList = useQuery({ ...pageQuery(site, "plans/"), enabled: wantsPlans });
  const viewsList = useQuery({ ...pageQuery(site, "snapshots/"), enabled: wantsViews });

  // Each plan reference's page, found in the list by its name and date.
  const planItems = plansList.data?.page.main ? items(plansList.data.page.main, "plan") : [];
  const pageFor = new Map<string, { path: string; label: string }>();
  for (const r of refs) {
    const m = planRef.exec(r);
    if (!m) continue;
    const listed = planItems.find((p) => text(p, "name") === m[2] && text(p, "date") === m[1]);
    const href = listed && (m[3] ? text(listed, "asBuilt") : text(listed, "url"));
    if (href) pageFor.set(r, { path: resolvePath("plans/", href), label: m[3] ? `${m[2]}'s as-built` : m[2] });
  }
  const viewPaths = wantsViews && viewsList.data?.page.main
    ? items(viewsList.data.page.main, "snapshot").map((v) => resolvePath("snapshots/", text(v, "url") ?? ""))
    : [];
  const paths = [...new Set([...[...pageFor.values()].map((p) => p.path), ...viewPaths])];
  const pages = useQueries({ queries: paths.map((p) => pageQuery(site, p)) });
  const pageAt = (path: string) => pages[paths.indexOf(path)];

  const out = new Map<string, Resolved>();
  for (const r of refs) {
    if (/^https?:\/\//.test(r)) {
      out.set(r, { kind: "web", href: r });
      continue;
    }
    const m = planRef.exec(r);
    if (m) {
      if (plansList.isPending) {
        out.set(r, { kind: "pending" });
        continue;
      }
      const found = pageFor.get(r);
      if (!found) {
        out.set(r, { kind: "problem", problem: `No plan ${m[2]} of ${m[1]} in the plans list.` });
        continue;
      }
      const q = pageAt(found.path);
      const main = q?.data?.page.main;
      if (!main) {
        out.set(r, q?.isError ? { kind: "problem", problem: `Couldn't read ${found.path}.` } : { kind: "pending" });
        continue;
      }
      if (!m[4]) {
        out.set(r, { kind: "plan", href: `/${found.path}`, title: text(main, "title") ?? found.label, plan: found.label });
        continue;
      }
      const entry = items(main, "entry").find((e) => norm(text(e, "title") ?? "") === norm(m[4]));
      if (!entry) {
        out.set(r, { kind: "problem", problem: `No entry "${m[4]}" in ${found.label}.` });
        continue;
      }
      const kind = text(entry, "kind") ?? "";
      out.set(r, {
        kind: "entry",
        href: `/${found.path.split("#")[0]}#${entry.element.id}`,
        entryKind: kind,
        title: text(entry, "title") ?? m[4],
        plan: found.label,
        open: kind === "Guess" && !text(entry, "answeredBy"),
        entry,
        files: items(entry, "anchor").flatMap((a) => {
          const place = text(a, "place");
          return place ? [resolvePath(found.path, place)] : [];
        }),
      });
      continue;
    }
    if (viewRef.test(r)) {
      if (viewsList.isPending || viewPaths.some((p) => pageAt(p)?.isPending)) {
        out.set(r, { kind: "pending" });
        continue;
      }
      const path = viewPaths.find((p) => {
        const main = pageAt(p)?.data?.page.main;
        return main && text(main, "file") === r;
      });
      const main = path && pageAt(path)?.data?.page.main;
      out.set(
        r,
        main
          ? { kind: "view", href: `/${path}`, title: text(main, "title") ?? r, sentence: text(main, "snapshotView") ?? "" }
          : { kind: "problem", problem: `No view in ${r} on the views list.` },
      );
      continue;
    }
    if (codeRef.test(r) && !r.startsWith("drafts/")) {
      out.set(r, { kind: "code", file: r });
      continue;
    }
    out.set(r, { kind: "problem", problem: "Not a reference: a line of prose, as written." });
  }
  return out;
}

/** The commit the site was built at, from its home's header: where code is opened "now". */
export function useHeadCommit(site: string): string | undefined {
  const home = useQuery(pageQuery(site, ""));
  return home.data?.page.header ? text(home.data.page.header, "commit") : undefined;
}
