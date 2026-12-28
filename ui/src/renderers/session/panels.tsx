// Part of the session (bolting): the trail of panels, its columns and their kinds.

import { act, actSelector, stopSelector } from "../../app/stops.ts";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isRemote, pageQuery, remoteRoot } from "../../app/api.ts";
import { PageContext, PanelContext, usePageContext } from "../../app/links.tsx";
import { contextFor, PageBody } from "../../app/PageView.tsx";
import { cursorMoved, cursorNow, landSoon, useKeys } from "../../app/keys.tsx";
import { has, type Item, items, text } from "../../microdata/microdata.ts";
import { lensFileAt, LensItemPanel, LensOutline, LensView, parseItemPanel, parseParagraphPanel, ParagraphPanel, parseWholePanel, WholePanel, parseTouchesPanel, TouchesPanel, useLensText } from "../lenses.tsx";
import { setWhere } from "../../app/status.ts";
import { type Step, stepOf, trailText } from "../../app/trail.ts";
import { Icon } from "../../app/Icon.tsx";
import { button, gap } from "./shared.tsx";
import { Session, LensIndex } from "./home.tsx";
import { draftWholePath, parseDraftEntry, DraftOutline, DraftWholePanel, DraftEntryPanel, DraftSheet } from "./draft.tsx";
import { BringKey, opensOf } from "./bring.tsx";
import { clickOrder, describe, listKey, listOrders, nextOrder, parseOrder, useSort } from "../../app/sorts.ts";
import { useSaveSettings, useSettings } from "../../app/api.ts";
import { say } from "../../app/status.ts";
import { Face, faceFrom, faceTitle, viewsListPath, questionsListPath, lensesListPath, GatherRoot, remotesListPath, RemoteHome, RemotesFace, ViewsFace, parseGuess, QuestionsFace, GuessPanel } from "./gathering.tsx";

// panels

/**
 * The panels to the right of panel 1, from the address: `p`, a list of the pages' paths
 * on the site, as the router writes a list (JSON) and reads it back.
 */
export function stackFrom(search: unknown): string[] {
  const p = (search as { p?: unknown } | undefined)?.p;
  const all = Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : typeof p === "string" ? [p] : [];
  // A search column from before gazar moved searching to the palette: the trail opens without it.
  return all.filter((x) => x !== "@search" && !x.startsWith("@search?"));
}

/** The session's address with these panels open. */
export function stackHref(pathname: string, stack: string[], face: Face = "session"): string {
  // An old address's raised sheets (`r`) are dropped: weighing went with the look (tobine).
  const q = [
    ...(face !== "session" ? [`face=${face}`] : []),
    ...(stack.length ? [`p=${encodeURIComponent(JSON.stringify(stack))}`] : []),
  ];
  return q.length ? `${pathname}?${q.join("&")}` : pathname;
}

export function useStack(): [string[], (next: string[]) => void] {
  const router = useRouter();
  const location = useLocation();
  const stack = stackFrom(location.search);
  const face = faceFrom(location.search);
  return [stack, (next) => router.navigate({ href: stackHref(location.pathname, next, face) })];
}

// panel kinds (calendered): what a column is, read once from its path

export interface Read {
  draft?: Item;
  page?: Item;
}

export interface Kind {
  /** A record page, read through the page query; otherwise the workshop's own, drawn by `render`. */
  page?: boolean;
  render?: (site: string) => ReactNode;
  needsDraft?: boolean;
  title: (read: Read) => string;
  step?: (read: Read, title: string) => Step;
  /** The record's own page for it, when the record has one. */
  record?: string;
  /** A list, which `/` filters in place (tobine). */
  list?: boolean;
}

/** The record's lists, which `/` filters in place rather than searching everything (tobine). */
const listPages = new Set(["plans/", "files/", "symbols/", "snapshots/", "guesses/", "published/", "adopted/"]);

/** Everything about a column, from its path. A new kind of column is one entry here. */
export function kindOf(path: string): Kind {
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const draftTitle = (r: Read) => r.draft ? text(r.draft, "title") : undefined;
  if (path === "@draft") return { render: (site) => <DraftSheet site={site} />, needsDraft: true, title: (r) => draftTitle(r) ? `Draft: ${draftTitle(r)}` : "The draft", record: "/draft/" };
  if (path === draftWholePath) return { render: (site) => <DraftWholePanel site={site} />, title: () => "The draft as a whole", record: "/draft/" };
  if (path === viewsListPath) return { render: () => <ViewsFace />, title: () => "Views", list: true };
  if (path === questionsListPath) return { render: () => <QuestionsFace />, title: () => "Open questions", list: true };
  if (path === lensesListPath) return { render: () => <LensIndex compact />, title: () => "Lenses", list: true };
  if (path === remotesListPath) return { render: () => <RemotesFace />, title: () => "Remotes", list: true };
  if (isRemote(page)) {
    // Another repository's published site (bunting): read by the browser, its own address the
    // reference and the record.
    const title = (r: Read) => (r.page && (text(r.page, "title") || text(r.page, "file"))) || page.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return {
      page: true,
      title,
      step: (r) => ({ side: "other", label: `Remote: ${title(r)}`, reference: () => Promise.resolve(path) }),
      record: path,
    };
  }
  const guess = parseGuess(path);
  if (guess) return { render: (site) => <GuessPanel site={site} path={guess} />, title: () => `Guess: ${hash?.replace(/-/g, " ") ?? ""}`, record: `/${guess}` };
  const draftId = parseDraftEntry(path);
  if (draftId) {
    return {
      render: (site) => <DraftEntryPanel site={site} id={draftId} />,
      needsDraft: true,
      title: (r) => {
        const e = r.draft && items(r.draft, "entry").find((e) => e.element.id === draftId);
        return e ? `Draft: ${text(e, "title")}` : "Draft entry";
      },
      step: (r, title) => stepOf(path, { title, draft: r.draft, draftId }),
      record: "/draft/",
    };
  }
  const item = parseItemPanel(path);
  if (item) return { render: () => <LensItemPanel {...item} />, title: () => item.reference };
  const touches = parseTouchesPanel(path);
  if (touches) return { render: () => <TouchesPanel file={touches} />, title: () => "Also touches" };
  const paragraph = parseParagraphPanel(path);
  if (paragraph) return { render: () => <ParagraphPanel {...paragraph} />, title: () => `A paragraph of the lens (${paragraph.index + 1})` };
  const whole = parseWholePanel(path);
  if (whole) return { render: () => <WholePanel file={whole} />, title: () => "The lens as a whole" };
  const lensFile = lensFileAt(page);
  if (lensFile) return { render: () => <LensView file={lensFile} compact />, title: () => `The lens, whole: ${page.replace(/^lenses\//, "").replace(/\/$/, "")}` };
  return {
    page: true,
    list: listPages.has(page),
    // A page's title, or a file page's file: never the address, with its query.
    title: (r) => (r.page && (text(r.page, "title") || text(r.page, "file"))) || page.replace(/\/$/, ""),
    step: (r, title) => stepOf(path, { title, page: r.page }),
    record: `/${path}`,
  };
}

/** One page of the site, drawn in a panel, its links opening panels past it. */
export function PanelPage({ site, path }: { site: string; path: string }) {
  const [where, hash] = path.split("#");
  const [page, search] = where.split("?");
  const kind = kindOf(path);
  const q = useQuery({ ...pageQuery(site, page), enabled: !!kind.page });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!hash || !q.data) return;
    // Scroll the panel only: scrollIntoView would slide the row of panels too.
    const el = ref.current?.querySelector(`[id="${CSS.escape(decodeURIComponent(hash))}"]`);
    const panel = el?.closest("[data-panel-scroll]");
    if (el && panel) panel.scrollTop += el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 40;
  }, [q.data, hash]);
  if (!kind.page) return <>{kind.render?.(site)}</>;
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading {page}…</p>;
  if (q.isError) return <p className="text-detail text-rose-700">Couldn't read {page}: {q.error.message}</p>;
  if (isRemote(page)) {
    // Not this repository's: no notes, lenses or copies from it; its links stay on its site.
    const ctx = { ...contextFor(site, page, q.data.page, false), root: remoteRoot(q.data) };
    const published = q.data.page.main?.element.getAttribute("itemprop")?.split(/\s+/).includes("publishedPage");
    return (
      <PageContext.Provider value={ctx}>
        <div ref={ref} className="space-y-4">
          {published && <AdoptCommand url={page} />}
          {q.data.page.kind === "home" ? <RemoteHome page={q.data.page} url={q.data.upstream} /> : <PageBody page={q.data.page} />}
        </div>
      </PageContext.Provider>
    );
  }
  return (
    <PageContext.Provider value={contextFor(site, page, q.data.page, true, search ? `?${search}` : "")}>
      <div ref={ref} className="space-y-4">
        {/* The home page's renderer is the session, trail and all; inside a column it would draw
            the trail inside itself, so a column shows the home page as its prose. */}
        <PageBody page={q.data.page} plain={q.data.page.kind === "home"} />
      </div>
    </PageContext.Provider>
  );
}

/** Adopting is the command's, not the workshop's (bunting): here's the command to run. */
function AdoptCommand({ url }: { url: string }) {
  const command = `phoropter adopt ${url}`;
  const [copied, setCopied] = useState(false);
  return (
    <p className="flex items-baseline gap-2 rounded bg-ground-soft px-3 py-2 text-detail text-ink-soft">
      <span>To adopt it, in your repository:</span>
      <code className="font-mono text-ink">{command}</code>
      <button
        type="button"
        className="ml-auto text-ink-faint hover:text-ink"
        onClick={() => navigator.clipboard.writeText(command).then(() => setCopied(true))}
      >
        {copied ? "copied" : "copy"}
      </button>
    </p>
  );
}

export interface Column {
  title: string;
  step: Step;
  record?: string;
}

/** Each column's title, step and record, from one set of queries: the draft when a column needs
 * it, and the page for each column that is one. Nothing but a page's column reads a page's cache. */
export function useColumns(site: string, stack: string[]): Column[] {
  const kinds = stack.map(kindOf);
  const draft = useQuery({ ...pageQuery(site, "draft/"), retry: false, enabled: kinds.some((k) => k.needsDraft) });
  const pages = useQueries({
    queries: stack.map((p, i) => ({ ...pageQuery(site, p.split("#")[0].split("?")[0]), enabled: !!kinds[i].page })),
  });
  return kinds.map((k, i) => {
    const read: Read = { draft: draft.data?.page?.main, page: k.page ? pages[i]?.data?.page?.main : undefined };
    const title = k.title(read);
    const step: Step = k.step?.(read, title) ?? { side: "other", label: title, reference: () => Promise.resolve(title) };
    return { title, step, record: k.record };
  });
}

/** A list column's orders, in its header (chambord): the one kept is marked with its way; a click
 * picks an order, or flips the one it is. */
function SortControl({ list }: { list: string }) {
  const [kept, setKept] = useSort(list);
  const o = parseOrder(kept);
  return (
    <span className="flex gap-1.5 text-label" title={describe(list, kept) ?? "as recorded"}>
      {listOrders[list].map((order) => (
        <button
          key={order.id}
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setKept(clickOrder(order.id, kept))}
          className={o?.id === order.id ? "font-semibold text-ground-ink" : "hover:text-ink"}
        >
          {order.label}{o?.id === order.id ? (o.desc ? " ↓" : " ↑") : ""}
        </button>
      ))}
      {o && <button type="button" onMouseDown={(e) => e.stopPropagation()} onClick={() => setKept(undefined)} className="hover:text-ink" title="as the record has it">×</button>}
    </span>
  );
}

export function Panel({ index, path, title, current, onFocus, onClose, children, tools, preview, filter, onFilter }: {
  index: number;
  /** What's in it, its `#hash` the entry followed here: where the cursor starts (perse). */
  path?: string;
  title: string;
  /** The panel keys act in. */
  current: boolean;
  onFocus: () => void;
  onClose?: () => void;
  children: ReactNode;
  tools?: ReactNode;
  /** The preview column (tobine): what the cursor's on, not a step taken; drawn lighter. */
  preview?: boolean;
  /** `/` on a list (tobine): the text its stops are filtered by; undefined, no filter. */
  filter?: string;
  onFilter?: (f: string | undefined) => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  // A filter hides the stops without its text, and keeps hiding them as the list redraws.
  useEffect(() => {
    const pane = scroll.current;
    if (!pane) return;
    const words = (filter ?? "").trim().toLowerCase();
    const apply = () => {
      for (const el of pane.querySelectorAll<HTMLElement>(stopSelector)) {
        const hide = !!words && !(el.textContent ?? "").toLowerCase().includes(words);
        if (el.hidden !== hide) el.hidden = hide;
      }
    };
    apply();
    if (!words) return;
    const watch = new MutationObserver(apply);
    watch.observe(pane, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [filter]);
  return (
    <section
      className="h-full w-[calc(50%-0.5rem)] flex-none"
      data-panel={preview ? undefined : index}
      data-panel-path={path}
      data-panel-preview={preview ? "" : undefined}
      data-panel-current={current ? "" : undefined}
      onMouseDown={onFocus}
    >
      {/* The preview sits back, turned away on its near edge, and swings into place when it's
          stepped into (how far is in tokens.css). It's this box that
          shrinks, not the section, so scrolling to the section measures its full size. */}
      <div
        className={`flex h-full flex-col overflow-hidden rounded-lg ring-1 transition duration-(--preview-swing) ease-out motion-reduce:transition-none ${
          preview ? "origin-left scale-(--preview-scale) [transform:perspective(1400px)_rotateY(var(--preview-turn))] bg-preview ring-ground-line" : `bg-white shadow-lg ${current ? "ring-ground-edge" : "ring-ground-line"}`
        }`}
      >
      <div
        className={`flex items-baseline gap-2 border-b px-4 py-1 text-label ${
          preview ? "border-dashed border-ground-line text-ink-faint"
          : current ? "border-ground-line bg-ground-strong text-ground-ink" : "border-ground-line bg-ground-soft text-ground-ink-soft"
        }`}
      >
        {preview && <span className="shrink-0 uppercase tracking-wide">preview</span>}
        <span className="truncate">{title}</span>
        <span className="ml-auto flex shrink-0 gap-2">
          {tools}
          {onClose && <button type="button" className="hover:text-ink" onClick={onClose} title="Close this panel"><Icon name="close" /></button>}
        </span>
      </div>
      {filter !== undefined && (
        <input
          autoFocus
          value={filter}
          onChange={(e) => onFilter?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onFilter?.(undefined);
              landSoon();
            } else if (e.key === "Enter") {
              e.preventDefault();
              (e.target as HTMLInputElement).blur();
              landSoon();
            }
          }}
          placeholder="filter this list · esc clears"
          className="border-b border-ground-line px-4 py-1 text-detail outline-none"
          data-filter
        />
      )}
      {/* The preview's scroll bar is unseen, not gone: its space is kept, so stepping in rewraps nothing. */}
      <div ref={scroll} className={`min-h-0 flex-1 overflow-y-auto p-4 ${preview ? "[scrollbar-color:transparent_transparent]" : ""}`} data-panel-scroll>{children}</div>
      </div>
    </section>
  );
}

/** The trail's minimap (plush): a box per column, the current filled, those on screen outlined,
 * the preview (or its placeholder) a ghost at the end. A click goes to a column; shift+click goes
 * there and closes everything right of it. It never scrolls: deep enough, it can't be read. */
function Minimap({ titles, current, onScreen, ghost, onGo, onCut, onGhost }: {
  titles: string[];
  current: number;
  onScreen: Set<number>;
  ghost?: string;
  onGo: (i: number) => void;
  onCut: (i: number) => void;
  onGhost: () => void;
}) {
  if (titles.length < 2 && !ghost) return null;
  // A page keeps its size until the trail is long, then shrinks to a sliver: deep enough, unreadable.
  const pages = [
    ...titles.map((title, i) => ({
      title,
      name: title,
      number: i + 1 as number | undefined,
      hint: i < titles.length - 1 ? "shift+click closes what's right of it" : undefined,
      here: i === current,
      seen: onScreen.has(i),
      go: (shift: boolean) => (shift ? onCut(i) : onGo(i)),
    })),
    ...(ghost
      ? [{ title: `next: ${ghost}`, name: `preview: ${ghost}`, number: undefined, hint: undefined, here: false, seen: onScreen.has(-1), go: onGhost }]
      : []),
  ];
  return (
    <nav aria-label="The trail" className="page-strip pointer-events-auto" data-minimap>
      {pages.map((p, i) => (
        <button
          key={i}
          type="button"
          aria-label={p.name}
          aria-current={p.here ? "location" : undefined}
          data-seen={p.seen ? "" : undefined}
          data-ghost={p.number === undefined ? "" : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => p.go(e.shiftKey)}
        >
          <span className="page" aria-hidden="true">
            <svg viewBox="0 0 20 26" preserveAspectRatio="none">
              <path d="M.5 .5H13.5L19.5 6.5V25.5H.5Z" />
              {p.number !== undefined && <path d="M13.5 .5V6.5H19.5" />}
            </svg>
            <span className="page-number">{p.number}</span>
          </span>
          <span className="page-name" aria-hidden="true">
            <span className="block truncate">{p.title}</span>
            {p.hint && <span className="block text-ink-faint">{p.hint}</span>}
          </span>
        </button>
      ))}
    </nav>
  );
}

export function Panels({ focus, draft, face }: { focus?: string; draft?: Item; face: Face }) {
  const ctx = usePageContext();
  const [stack, setStack] = useStack();
  const cols = useColumns(ctx.site, stack);
  const titles = cols.map((c) => c.title);
  const steps = cols.map((c) => c.step);
  const lens = useLensText(focus ?? undefined).data?.lens;
  const lensTitle = lens?.title ?? focus ?? "";
  const keys = useKeys();
  const settings = useSettings();
  const saveSettings = useSaveSettings();
  // The trail (wincey): column 0 is the root (the draft, the lens, a face), and each later column
  // is what the one before it opened, half the width each, the row scrolling to the current one.
  // Opening from a column drops whatever was right of it; h/l walk the trail.
  const columns = stack.length + 1;
  const second = stack.length ? stack[stack.length - 1] : undefined;
  const [current, setCurrent] = useState(columns - 1);
  // Arriving in a column, by a key or a click, the cursor starts where you came in (perse).
  useEffect(() => {
    setCurrent(columns - 1);
    landSoon();
  }, [columns, second]);
  const openFrom = (column: number) => (path: string) => {
    setStack([...stack.slice(0, column), path]);
    setCurrent(column + 1);
  };
  // The preview (tobine): in the trail's last column, what the stop under the cursor opens, shown
  // in the next one, as Finder's column view does; Enter or l steps in. Not in the address.
  // It belongs to the trail it was read on, so the moment it's stepped into it's a column, not both.
  const trail = stack.join("|");
  const [previewed, setPreviewed] = useState<{ trail: string; path?: string; here?: boolean; code?: boolean }>();
  const preview = previewed?.trail === trail ? previewed.path : undefined;
  // In the last column on a row with nothing to open, a placeholder keeps the preview's place, so
  // the columns don't slide (scrim).
  const nothing = previewed?.trail === trail && previewed.here && !preview ? { code: !!previewed.code } : undefined;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const follow = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const stop = cursorNow();
        // Taken away (by `/`, or h before it lands), the cursor leaves the preview as it was (mungo).
        if (!stop) return;
        const panel = stop.closest("[data-panel]")?.getAttribute("data-panel");
        const here = panel === String(columns - 1);
        setPreviewed({ trail, path: here ? opensOf(stop) : undefined, here, code: !!stop.querySelector(actSelector("zoom")) });
      }, 80);
    };
    follow();
    addEventListener(cursorMoved, follow);
    return () => {
      clearTimeout(timer);
      removeEventListener(cursorMoved, follow);
    };
  }, [columns, trail]);
  useEffect(() => {
    // The placeholder is scrolled to as the preview is, so the two take turns in one place (scrim).
    if (preview || nothing) row.current?.querySelector("[data-panel-preview]")?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [preview, !!nothing]);
  // The preview's title, read as a column's is, so it says the page, not its path.
  const previewTitle = useColumns(ctx.site, preview ? [preview] : [])[0]?.title;
  // `/` on a list filters it in place; the filter is the column's own, gone when it closes.
  const [filters, setFilters] = useState<Record<string, string | undefined>>({});
  const filterKey = (i: number) => `${i}:${stack[i] ?? ""}`;
  const open = openFrom(0);
  const row = useRef<HTMLDivElement>(null);
  // Which columns are on screen, for the minimap's outline (plush): measured as the row scrolls.
  const [onScreen, setOnScreen] = useState<Set<number>>(new Set([0]));
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const seen = new Set<number>();
      el.querySelectorAll<HTMLElement>("[data-panel], [data-panel-preview]").forEach((p) => {
        const r = p.getBoundingClientRect();
        const shown = Math.min(r.right, box.right) - Math.max(r.left, box.left);
        // The preview counts as -1: the ghost at the strip's end.
        if (shown > r.width / 2) seen.add(p.hasAttribute("data-panel-preview") ? -1 : Number(p.getAttribute("data-panel")));
      });
      setOnScreen((was) => (was.size === seen.size && [...seen].every((i) => was.has(i)) ? was : seen));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    addEventListener("resize", measure);
    const settle = setTimeout(measure, 400);
    return () => {
      el.removeEventListener("scroll", measure);
      removeEventListener("resize", measure);
      clearTimeout(settle);
    };
  });
  useEffect(() => {
    row.current?.querySelector(`[data-panel="${current}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [current, columns]);
  // 0, or the status line's button: back to the root and the column it opened first.
  const backToStart = () => {
    setStack(stack.slice(0, 1));
    setCurrent(stack.length ? 1 : 0);
  };
  useEffect(() => {
    keys.setPanels({
      move: (d) => {
        // l from the last column steps into the preview, as Enter does.
        if (d > 0 && current === columns - 1 && preview) return openFrom(columns - 1)(preview);
        setCurrent(Math.max(0, Math.min(columns - 1, current + d)));
      },
      end: () => setCurrent(columns - 1),
      sort: () => {
        const here = current > 0 ? stack[current - 1] : undefined;
        const list = here ? listKey(here) : undefined;
        if (!list) return say("Nothing here sorts: s sorts one of the record's lists.");
        const next = nextOrder(list, settings.data?.sort?.[list]);
        saveSettings.mutate({ sort: { ...(settings.data?.sort ?? {}), [list]: next ?? "" } });
        say(`${list[0].toUpperCase()}${list.slice(1)}: ${describe(list, next) ?? "as the record has it"}`);
      },
      find: () => {
        const at = current - 1;
        const here = at >= 0 ? stack[at] : undefined;
        if (here && kindOf(here).list) {
          setFilters({ ...filters, [filterKey(at)]: filters[filterKey(at)] ?? "" });
          return;
        }
        // Anywhere else, the palette, ready to type; what it opens goes on the trail's end (gazar).
        keys.openLibrary({ typing: true });
      },
      close: () => {
        if (current === 0) return false;
        // At the trail's end, close this column; further back, the trail breaks here: close
        // everything right of it, and stay.
        if (current < columns - 1) setStack(stack.slice(0, current));
        else {
          setStack(stack.slice(0, current - 1));
          setCurrent(current - 1);
        }
        return true;
      },
      home: backToStart,
    });
    return () => keys.setPanels(undefined);
  });
  const rootFile = face === "draft" && draft ? "drafts/plan.draft.md" : face === "session" && focus ? focus : undefined;
  const first = face === "draft" && draft ? `Draft: ${text(draft, "title")}` : face !== "session" ? faceTitle[face] : focus ? `Session: ${lensTitle}` : "No session";
  // The status line says where you are on the trail, with the copy, the record and, past the
  // second column, the way back (wincey). The panels' titles say only what each is.
  const whereNow = current === 0 ? first : steps[current - 1]?.label;
  useEffect(() => {
    const record = current > 0 ? cols[current - 1]?.record : undefined;
    setWhere(whereNow
      ? { text: `${current + 1} of ${columns} · ${whereNow}`, copy: () => trailText(first, steps.slice(0, current), undefined, rootFile), record, home: columns > 2 ? backToStart : undefined }
      : undefined);
    return () => setWhere(undefined);
  }, [whereNow, current, columns, stack.join("|")]);

  const up = keys.libraryOpen;
  return (
    <div className="relative -mx-6 flex h-[calc(100vh-2.6rem)] flex-col">
    <div
      ref={row}
      inert={up}
      style={{ gap, padding: gap }}
      className="flex min-h-0 flex-1 overflow-x-auto overflow-y-hidden bg-stone-300"
    >
      <Panel
        index={0}
        title={first}
        current={!up && current === 0}
        onFocus={() => setCurrent(0)}

      >
        <PanelContext.Provider value={{ open, next: stack[0] }}>
          <div className="space-y-4">
            {face === "gathering"
              ? <GatherRoot />
              : face === "draft" && draft
              ? <DraftOutline draft={draft} focus={focus} focusTitle={lensTitle} />
              : (
                <>
                  {focus ? <LensOutline file={focus} /> : <p className="text-detail text-ink-faint">No focus lens: the draft answers no session.</p>}
                </>
              )}
          </div>
        </PanelContext.Provider>
      </Panel>
      {/* The preview is drawn as the column it would become, under the same key, so stepping in
          keeps the panel, and it can be seen to grow. */}
      {(preview ? [...stack, preview] : stack).map((path, i) => {
        const ahead = i === stack.length;
        const list = ahead ? undefined : listKey(path);
        return (
          <Panel
            key={`${i}:${path}`}
            index={i + 1}
            path={path}
            title={ahead ? previewTitle ?? path : steps[i]?.label ?? titles[i]}
            current={!up && !ahead && current === i + 1}
            onFocus={() => ahead ? openFrom(i)(path) : setCurrent(i + 1)}
            onClose={ahead ? undefined : () => setStack(stack.slice(0, i))}
            preview={ahead}
            tools={list ? <SortControl list={list} /> : undefined}
            filter={ahead ? undefined : filters[filterKey(i)]}
            onFilter={(f) => setFilters({ ...filters, [filterKey(i)]: f })}
          >
            <PanelContext.Provider value={ahead ? { open: (p) => setStack([...stack, path, p]) } : { open: openFrom(i + 1), next: stack[i + 1] }}>
              <PanelPage site={ctx.site} path={path} />
            </PanelContext.Provider>
          </Panel>
        );
      })}
      {nothing && (
        <Panel key={`${stack.length}:nothing`} index={columns} title="nothing to step into" current={false} onFocus={() => {}} preview>
          <p className="text-detail text-ink-soft">
            Nothing to preview here: this row doesn't open a page.{nothing.code ? " z shows its code." : ""}
          </p>
        </Panel>
      )}
      {!preview && !nothing && !stack.length && (
        <div className="flex w-[calc(50%-0.5rem)] flex-none items-center justify-center rounded-lg border border-dashed border-stone-400 text-detail text-ink-soft">
          enter on a line opens it here
        </div>
      )}
    </div>
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <Minimap
        titles={[first, ...stack.map((_, i) => steps[i]?.label ?? titles[i])]}
        current={current}
        onScreen={onScreen}
        ghost={preview ? previewTitle ?? preview : nothing ? "nothing to step into" : undefined}
        onGo={(i) => {
          setCurrent(i);
          landSoon();
        }}
        onCut={(i) => {
          setStack(stack.slice(0, i));
          setCurrent(i);
          landSoon();
        }}
        onGhost={() => preview && openFrom(columns - 1)(preview)}
      />
    </div>
    {focus && current > 0 && second && (
      <BringKey key={second} site={ctx.site} path={second} focus={focus} />
    )}
    </div>
  );
}
