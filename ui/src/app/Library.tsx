// The explorer (brocade), grown into the library (matelasse), a palette (organza), its name since tabaret: everything, lenses
// and views first, each last touched first. Type to filter; `esc` from the filter to the
// list, where `j`/`k` move, `enter` opens (a panel in the session, when there is one; a lens it focuses), `i`
// inserts the reference into the note you came from, `a` brings it into the session's
// lens (or the open one), `f` makes a lens the focus, `y` copies it for an agent; `/` filters
// again, and `esc` closes. The record is from phoropter's pages; the lenses from drafts/.
// It opens on the list, as nvim-tree does; `↓`, `tab` or `ctrl+j` from the filter go
// back to the list (Jeff: with nothing typed there was no way down).

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { has, items, text } from "../microdata/microdata.ts";
import { lensPath, post, useLensList } from "../renderers/lenses.tsx";
import { pageQuery } from "./api.ts";
import { useKeys } from "./keys.tsx";
import { withZoom } from "./zoom.tsx";
import { Backdrop, faceFrom, stackFrom, stackHref } from "../renderers/session.tsx";
import { Icon } from "./Icon.tsx";
import { say } from "./status.ts";
import { NewLensButton } from "../renderers/session.tsx";

// Each row's kind as an icon, beside its words (lockram).
const rowIcon = (r: { kind: string; path: string }) =>
  r.kind === "face" ? (r.path === "?face=views" ? "views-to-tend" : "question") : r.kind === "guess" ? "question" : r.kind;

interface Row {
  kind: "plan" | "entry" | "guess" | "lens" | "view" | "file" | "code" | "face";
  label: string;
  sub: string;
  /** The page, as a path on the site. */
  path: string;
  /** What a reference is made from. */
  plan?: string;
  entry?: { kind: string; title: string };
  /** A reference that needs no server: a lens's file, a file's path. */
  fixed?: string;
  /** For a plan: its entries' rows; for a view, its evidence. */
  children?: Row[];
  /** For a view's evidence: the view's file, brought in with it so the entry lands under it. */
  view?: string;
}

/** How the library opens (the showboat after grenadine): on a prefix, or on the lenses to change the focus. */
export interface LibraryStart {
  prefix?: string;
  lenses?: boolean;
  /** Opened by `/` (gazar): in its filter, ready to type. */
  typing?: boolean;
}

/** A view's evidence, as rows: its entries, whole plans and code, each to bring in alone. */
function evidenceRows(viewPath: string, main: import("../microdata/microdata.ts").Item, viewFile?: string): Row[] {
  return items(main, "evidence").flatMap((ev): Row[] => {
    const a = items(ev, "anchor")[0];
    const where = a && text(a, "where");
    if (!where) return [];
    const target = text(a, "target");
    const [file, title] = where.split(" › ");
    if (file.startsWith("snapshots/")) return [];
    if (target && title) {
      const shown = (a.values.find((v) => v.name === "target")?.element.textContent ?? "").trim();
      const kind = /^(\w+):/.exec(shown)?.[1] ?? "";
      return [{
        kind: "entry" as const,
        label: shown.replace(/^\w+:\s*/, ""),
        sub: `${kind} · ${file.replace(/^plans\/\d{4}-\d{2}-\d{2}-/, "").replace(/\.md$/, "")}`,
        path: resolve(viewPath, target),
        plan: file,
        entry: { kind, title },
        view: viewFile,
      }];
    }
    if (file.startsWith("plans/")) {
      return [{ kind: "plan" as const, label: file, sub: "whole plan", path: resolve(viewPath, target ?? ""), plan: file, view: viewFile }];
    }
    return [{ kind: "code" as const, label: file, sub: "code", path: file, fixed: file, view: viewFile }];
  });
}

const span = (ref: string) => (ref.includes("`") ? "`` " + ref + " ``" : "`" + ref + "`");

async function referenceFor(row: Row): Promise<string> {
  if (row.fixed) return row.fixed;
  if (!row.plan) throw new Error("Nothing to refer to.");
  const res = await fetch("/api/reference", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "plan", file: row.plan, entry: row.entry }),
  });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error);
  return reply.reference as string;
}

/** A path on the site, from an href on the page at `base`. */
const resolve = (base: string, href: string) => new URL(href, `http://x/${base}`).pathname.slice(1) + new URL(href, `http://x/${base}`).hash;

/** Everything the library lists, as rows (tobine: the search column lists the same): the
 * lenses, the views with their evidence, the plans with their entries, the open guesses and the
 * files plans point at. */
export function useEverything(site: string) {
  const plansList = useQuery(pageQuery(site, "plans/"));
  const home = useQuery(pageQuery(site, ""));
  const local = site === "local";
  const lensList = useLensList();
  const focus = local ? lensList.data?.focus ?? undefined : undefined;
  const viewsList = useQuery(pageQuery(site, "snapshots/"));
  const viewPaths = viewsList.data?.page.main
    ? items(viewsList.data.page.main, "snapshot").map((v) => resolve("snapshots/", text(v, "url") ?? ""))
    : [];
  const viewPages = useQueries({ queries: viewPaths.map((p) => pageQuery(site, p)) });
  // A view's take, dated by its commit, so the stale sink (Noguchi).
  const takes = viewPages.map((q) => (q.data?.page.main ? text(q.data.page.main, "at") ?? "" : ""));
  const taken = useQuery({
    queryKey: ["commits", ...takes],
    queryFn: async (): Promise<{ commits: { sha: string; date: string }[] }> => {
      const res = await fetch("/api/commits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shas: takes.filter(Boolean) }) });
      return res.ok ? res.json() : { commits: [] };
    },
    enabled: local && takes.some(Boolean),
  });
  const files = useQuery(pageQuery(site, "files/"));
  const planPaths = (plansList.data?.page.main ? items(plansList.data.page.main, "plan") : [])
    .map((p) => resolve("plans/", text(p, "url") ?? ""))
    .reverse(); // newest first
  // Every plan's page, read once and kept, so entries can be filtered by title.
  const planPages = useQueries({ queries: planPaths.map((p) => pageQuery(site, p)) });

  const plans: Row[] = planPaths.flatMap((path, i) => {
    const main = planPages[i]?.data?.page.main;
    if (!main) return [];
    const file = text(main, "file") ?? "";
    const name = text(main, "name") ?? "";
    return [{
      kind: "plan" as const,
      label: text(main, "title") ?? name,
      sub: `${name} · ${text(main, "date") ?? ""}`,
      path,
      plan: file,
      children: items(main, "entry").map((e) => ({
        kind: "entry" as const,
        label: text(e, "title") ?? "",
        sub: `${text(e, "kind")} · ${name}`,
        path: `${path}#${e.element.getAttribute("id") ?? ""}`,
        plan: file,
        entry: { kind: text(e, "kind") ?? "", title: text(e, "title") ?? "" },
      })),
    }];
  });
  const byName = new Map(plans.map((p) => [p.sub.split(" · ")[0], p.plan]));
  const guesses: Row[] = (home.data?.page.main ? items(home.data.page.main, "openGuess") : []).map((g) => ({
    kind: "guess",
    label: text(g, "title") ?? "",
    sub: `open guess · ${text(g, "plan")}`,
    path: resolve("", text(g, "url") ?? ""),
    plan: byName.get(text(g, "plan") ?? ""),
    entry: { kind: "Guess", title: text(g, "title") ?? "" },
  }));
  // A lens the person here asked to drop leaves the list's top at once, last and marked (fustian).
  const me = lensList.data?.me;
  const mine = (l: { dropAskedBy?: string }) => !!l.dropAskedBy && l.dropAskedBy === me;
  const lensRows: Row[] = [...(local ? lensList.data?.lenses ?? [] : [])]
    .sort((a, b) => Number(mine(a)) - Number(mine(b)))
    .map((l) => ({
      kind: "lens",
      label: l.title,
      sub: `lens · ${l.count} items${l.file === focus ? " · the focus" : ""}${
        l.dropAskedBy ? (mine(l) ? " · asked to drop" : ` · ${l.dropAskedBy} asks to drop`) : l.waiting ? " · notes waiting" : ""
      }`,
      path: lensPath(l.file),
      fixed: l.file,
    }));
  const dateOf = (sha: string) => taken.data?.commits.find((c) => sha && c.sha.startsWith(sha))?.date ?? "";
  const viewRows: Row[] = viewPaths
    .map((path, i) => ({ path, main: viewPages[i]?.data?.page.main }))
    .filter((v): v is { path: string; main: NonNullable<typeof v.main> } => !!v.main)
    .map(({ path, main }) => ({
      kind: "view" as const,
      label: text(main, "title") ?? path,
      sub: `view · ${(text(main, "file") ?? "").replace(/^snapshots\//, "")} · ${text(main, "snapshotView") ?? ""}`,
      path,
      fixed: text(main, "file"),
      taken: dateOf(text(main, "at") ?? ""),
      children: evidenceRows(path, main, text(main, "file")),
    }))
    .sort((a, b) => b.taken.localeCompare(a.taken));
  const fileRows: Row[] = (files.data?.page.main ? items(files.data.page.main, "place") : []).map((f) => ({
    kind: "file",
    label: text(f, "file") ?? text(f, "name") ?? "",
    sub: `file${has(f, "entryCount") ? ` · ${text(f, "entryCount")} entries` : ""}`,
    path: resolve("files/", text(f, "url") ?? ""),
    fixed: text(f, "file") ?? text(f, "name"),
  }));

  return { plans, guesses, lensRows, viewRows, fileRows, focus, local, home, lensList, taken, planPages, plansList };
}

export function Library({ site, onClose, start }: { site: string; onClose: () => void; start?: LibraryStart }) {
  const keys = useKeys();
  const router = useRouter();
  const client = useQueryClient();
  const [filter, setFilter] = useState(start?.prefix ?? "");
  const [mode, setMode] = useState<"filter" | "list">(start?.typing ? "filter" : "list");
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // Nothing waits behind the palette now that opening never raises a sheet (tobine).
  const behind = false;

  const { plans, guesses, lensRows, viewRows, fileRows, focus, local, home, lensList, taken, planPages, plansList } = useEverything(site);
  // `#`: the working tree's files by path, for the repository here only (sendal).
  const isCode = filter.trimStart().startsWith("#");
  const isViews = filter.trimStart().startsWith("@");
  const isQuestions = filter.trimStart().startsWith("?");
  const codeTerms = filter.trim().slice(1).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const tracked = useQuery({
    queryKey: ["tracked-files"],
    queryFn: async (): Promise<{ files: string[] }> => {
      const res = await fetch("/api/files", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    enabled: isCode && local,
  });
  // The home's faces, as rows (wadmal): the work's switch from the keyboard, now that
  // space v and space q are gone; enter turns the face.
  const faceRows: Row[] = local
    ? [
      { kind: "face", label: "Views to tend", sub: "a face of the home · since, behind, ahead", path: "?face=views" },
      { kind: "face", label: "Open questions", sub: "a face of the home · the open guesses, by plan", path: "?face=questions" },
    ]
    : [];
  const stories = new Map(fileRows.map((f) => [f.fixed ?? "", f.sub]));
  const codeRows: Row[] = isCode && local
    ? (tracked.data?.files ?? [])
      .filter((f) => codeTerms.every((t) => f.toLowerCase().includes(t)))
      .slice(0, 80)
      .map((f) => ({
        kind: "code" as const,
        label: f,
        sub: stories.get(f)?.replace(/^file · /, "") ?? "",
        path: f,
        fixed: f,
      }))
    : [];

  // The library serves the session you're in: in one, no lenses (changing the focus is its
  // own act, space F), views first, each opening to its evidence to cherry-pick from.
  const inSession = local && !!focus && !start?.lenses;
  const fold = (rs: Row[]) => rs.flatMap((r) => [r, ...(open.has(r.path) ? r.children ?? [] : [])]);
  const rows: Row[] = useMemo(() => {
    if (isCode) return codeRows;
    const words = filter.trim().replace(/^[@?]/, "").trim().toLowerCase();
    const match = (r: Row) => `${r.label} ${r.sub}`.toLowerCase().includes(words);
    if (start?.lenses && !words) return lensRows;
    if (isViews) return fold(viewRows.filter(match));
    if (isQuestions) return guesses.filter(match).slice(0, 80);
    // Out of a session, picking a lens is the job: views are an @ away (Jeff).
    if (!words) return [...faceRows, ...(inSession ? fold(viewRows) : lensRows)];
    const all = [
      ...faceRows,
      ...(inSession ? [] : lensRows),
      ...viewRows,
      ...plans,
      ...plans.flatMap((p) => p.children ?? []),
      ...guesses,
      ...fileRows,
    ];
    return all.filter(match).slice(0, 80);
    // Rebuilt from the pages on every render; cheap at this size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, open, plans.length, guesses.length, lensRows.length, viewRows.length, taken.data, fileRows.length, planPages.filter((p) => p.data).length, tracked.data]);

  const row = rows[Math.min(at, rows.length - 1)];
  const canInsert = !!keys.editor && !!row && (!!row.plan || !!row.fixed);
  // Bringing in: into the lens that's open, else the session's (matelasse).
  const into = keys.openLens ?? focus;
  const canAdd = !!into && !!row && !start?.lenses && (!!row.plan || row.kind === "view" || row.kind === "code");
  // `l` unfolds a view's evidence or a plan's entries, in a session or out (wadmal): enter
  // never does, it opens.
  const canFold = (row?.kind === "view" || (row?.kind === "plan" && !filter.trim())) && !!row.children?.length && !(filter.trim() && !isViews);
  // `f` makes a lens the focus, or on the focus sets it down (fustian).
  const canFocus = row?.kind === "lens";
  const settingDown = canFocus && row?.fixed === focus;

  useEffect(() => {
    if (start?.typing) return void input.current?.focus();
    if (!behind) panel.current?.focus();
  }, [behind]);
  useEffect(() => {
    setAt(0);
  }, [filter]);
  useEffect(() => {
    panel.current?.querySelector(`[data-row="${at}"]`)?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const act = async (what: "open" | "show" | "fold" | "insert" | "add" | "copy" | "focus") => {
    if (!row) return;
    try {
      if (what === "show") {
        // `o`: open it to the right, even a view.
        onClose();
        const loc = router.state.location;
        const onHome = loc.pathname === "/s/";
        const face = onHome ? faceFrom(loc.search) : "session";
        if (local && (focus || face !== "session")) {
          router.navigate({ href: stackHref("/s/", [...(onHome ? stackFrom(loc.search) : []), row.path], face) });
        } else router.navigate({ href: `/s/${row.path}` });
        return;
      }
      if (what === "fold") {
        // A view opens to its evidence, in place: the cherry-pick (Jeff); `l`, never enter.
        const next = new Set(open);
        next.has(row.path) ? next.delete(row.path) : next.add(row.path);
        setOpen(next);
        return;
      }
      if (what === "open") {
        if (row.kind === "face") {
          onClose();
          router.navigate({ href: `/s/${row.path}` });
          return;
        }
        if (row.kind === "code") {
          onClose();
          // The code at the commit the site was built at, in the overlay over this page.
          const commit = home.data?.page.header ? text(home.data.page.header, "commit") : undefined;
          if (!commit) throw new Error("No commit to open it at yet.");
          const loc = router.state.location;
          router.navigate({ href: `${loc.pathname}${withZoom(loc.searchStr, { file: row.path, commit })}` });
          return;
        }
        // What you open goes on the end of the trail you're on, in a session or not (tobine):
        // it used to be raised over the lens, and from a page it replaced the trail.
        const loc = router.state.location;
        const onHome = loc.pathname === "/s/";
        const face = onHome ? faceFrom(loc.search) : "session";
        onClose();
        if (local && (focus || face !== "session")) {
          const here = onHome ? stackFrom(loc.search) : [];
          router.navigate({ href: stackHref("/s/", [...here, row.path], face) });
          return;
        }
        router.navigate({ href: `/s/${row.path}` });
      } else if (what === "insert" && canInsert) {
        const ref = await referenceFor(row);
        onClose();
        keys.editor!.insert(span(ref));
      } else if (what === "add" && canAdd) {
        // Evidence picked from a view brings the view too, so it lands under it.
        const viewToo = row.view ? await post({ action: "append", lens: { file: into! }, reference: row.view }) : undefined;
        const r = row.plan
          ? await post({ action: "append", lens: { file: into! }, plan: row.plan, entry: row.entry })
          : await post({ action: "append", lens: { file: into! }, reference: row.fixed });
        client.invalidateQueries({ queryKey: ["page", site] });
        say(`${r.added ? "Brought into" : "Already in"} ${into}${viewToo?.added ? `, with its view ${row.view}` : ""}.`);
      } else if (what === "focus" && canFocus) {
        await post({ action: "focus", file: settingDown ? null : row.fixed });
        client.invalidateQueries({ queryKey: ["focus"] });
        client.invalidateQueries({ queryKey: ["page", site] });
        // A new focus is a new session: the panels close, and it's panel 1 (Jeff).
        onClose();
        router.navigate({ href: "/s/" });
      } else if (what === "copy") {
        const ref = await referenceFor(row);
        await navigator.clipboard.writeText(ref).then(
          () => say(`Copied: ${ref}`),
          () => say(`For an agent: ${ref}`),
        );
      }
    } catch (e) {
      say((e as Error).message);
    }
  };

  const toList = () => {
    setMode("list");
    input.current?.blur();
    panel.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    const move = (d: number) => setAt((n) => Math.max(0, Math.min(rows.length - 1, n + d)));
    // From the filter, down goes into the list.
    if (mode === "filter" && (e.key === "ArrowDown" || e.key === "Tab" || (e.ctrlKey && e.key === "j"))) {
      e.preventDefault();
      return toList();
    }
    if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "j")) return (e.preventDefault(), move(1));
    if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "k")) return (e.preventDefault(), move(-1));
    if (e.key === "Enter") {
      e.preventDefault();
      // A lens is listed to be focused (tabaret): enter focuses it, and on the focus goes
      // back to the session; setting it down is f's. o opens it to look at.
      if (settingDown) {
        onClose();
        router.navigate({ href: "/s/" });
        return;
      }
      return act(canFocus ? "focus" : "open");
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (mode === "filter") toList();
      else onClose();
      return;
    }
    if (mode === "list") {
      const k: Record<string, () => void> = {
        j: () => move(1),
        k: () => move(-1),
        i: () => act("insert"),
        a: () => act("add"),
        o: () => row?.kind !== "face" && act("show"),
        l: () => canFold && act("fold"),
        f: () => act("focus"),
        y: () => act("copy"),
        "/": () => {
          setMode("filter");
          input.current?.focus();
        },
        // A prefix starts the filter with itself, as / does (Jeff).
        ...Object.fromEntries(["@", "?", "#"].map((c) => [c, () => {
          setFilter(`${c} `);
          setMode("filter");
          input.current?.focus();
        }])),
      };
      if (k[e.key]) {
        e.preventDefault();
        k[e.key]();
      }
    }
  };

  const loading = plansList.isPending || planPages.some((p) => p.isPending);
  const hints = [
    isCode ? "enter its code" : row?.kind === "face" ? "enter turn the face" : inSession ? "enter weigh it" : canFocus ? (settingDown ? "enter back to the session · o look at it" : "enter make it the focus · o look at it")
      : "enter open",
    ...(canFold ? [open.has(row.path) ? "l fold it" : "l unfold it"] : []),
    ...(row && row.kind !== "face" && !canFocus && !isCode ? ["o open it to the right"] : []),
    ...(canInsert ? ["i insert in the note"] : []),
    ...(canAdd ? [`a bring into ${into === focus ? "the session" : "the lens"}`] : []),
    ...(settingDown ? ["f leave the session"] : []),
    ...(row?.kind === "face" ? [] : ["y copy for agent"]),
    mode === "list" ? "j/k move · / filter" : "↓ or esc to the list",
    "esc close",
  ];

  return (
    <div className={behind ? "hidden" : ""}>
    <Backdrop onClick={onClose} />
    <div className="pointer-events-none fixed inset-0 z-40 flex justify-center px-6 pt-[12vh]">
    <div
      ref={panel}
      tabIndex={-1}
      onKeyDown={onKey}
      data-library
      className="pointer-events-auto flex max-h-[70vh] w-[48rem] max-w-full flex-col self-start overflow-hidden rounded-lg border border-ground-edge bg-white shadow-2xl outline-none"
    >
      <p className="border-b border-ground-line bg-ground-strong px-4 py-1.5 text-label font-semibold text-ground-ink">
        {start?.lenses ? "changing the focus" : "the library"}
      </p>
      {/* Starting a lens is something you look for, so it's here (tarpaulin). */}
      {!start?.lenses && site === "local" && (
        <div className="border-b border-stone-200 px-2 py-1.5"><NewLensButton onMade={onClose} /></div>
      )}
      <div className="border-b border-stone-200 p-2">
        {start?.lenses && <p className="mb-1 text-label font-semibold text-ink-soft">Change the focus? It ends the session you're in.</p>}
        <input
          ref={input}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onFocus={() => setMode("filter")}
          placeholder={start?.lenses ? "Change the focus? Pick a lens…" : "Views, plans, entries, files… @ views · ? questions · # code"}
          className="w-full rounded border border-stone-300 px-2 py-1"
        />
        <p className="mt-1 text-label text-ink-faint">
          {loading ? "Reading every plan… " : ""}
          {hints.join(" · ")}
        </p>
      </div>
      <ul className="flex-1 overflow-y-auto py-1 text-detail">
        {rows.map((r, i) => (
          <li
            key={`${r.kind}:${r.path}`}
            data-row={i}
            onMouseDown={(e) => {
              e.preventDefault();
              setAt(i);
            }}
            onDoubleClick={() => act("open")}
            className={`flex cursor-default items-center gap-2.5 border-l-[3px] py-1.5 pr-3 ${(r.kind === "entry" && !filter) || r.view ? "pl-8" : "pl-2"} ${
              i === at ? (mode === "list" ? "border-sky-500 bg-sky-50" : "border-stone-400 bg-stone-100") : "border-transparent"
            }`}
          >
            {/* the fold's caret in a gutter of its own, so every row's icon lines up (lockram) */}
            <span className="w-3 shrink-0 text-ink-faint">
              {((r.kind === "plan" && !filter && !r.view) || (r.kind === "view" && r.children?.length && (!filter.trim() || isViews))) && (
                <Icon name={open.has(r.path) ? "fold" : "unfold"} size="0.9em" />
              )}
            </span>
            <Icon
              name={rowIcon(r)}
              size="1.6em"
              className={i === at && mode === "list" ? "text-sky-600" : "text-ink-faint"}
            />
            <div className="min-w-0 flex-1">
              <div className={`truncate ${r.kind === "code" ? "font-mono text-label" : ""} ${i === at ? "text-ink" : "text-ink"}`}>
                {r.label}
              </div>
              {r.sub && <div className="truncate text-label text-ink-faint">{r.sub}</div>}
            </div>
          </li>
        ))}
        {isCode && !local && (
          <li className="px-3 py-2 text-ink-faint">
            # finds code in the repository here. Another project's code is a forge link away, from enhance on its views.
          </li>
        )}
        {!loading && rows.length === 0 && !(isCode && !local) && <li className="px-3 py-2 text-ink-faint">Nothing matches.</li>}
      </ul>
    </div>
    </div>
    </div>
  );
}
