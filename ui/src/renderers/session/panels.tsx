// Part of the session (bolting): the trail of panels, its columns and their kinds.

import { act } from "../../app/stops.ts";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isRemote, pageQuery, remoteRoot } from "../../app/api.ts";
import { PageContext, PanelContext, usePageContext } from "../../app/links.tsx";
import { contextFor, PageBody } from "../../app/PageView.tsx";
import { landSoon, useKeys } from "../../app/keys.tsx";
import { has, type Item, items, text } from "../../microdata/microdata.ts";
import { lensFileAt, LensItemPanel, LensOutline, LensView, parseItemPanel, parseParagraphPanel, ParagraphPanel, parseWholePanel, WholePanel, parseTouchesPanel, TouchesPanel, useLensText } from "../lenses.tsx";
import { setWhere } from "../../app/status.ts";
import { type Step, stepOf, trailText } from "../../app/trail.ts";
import { Icon } from "../../app/Icon.tsx";
import { button, gap } from "./shared.tsx";
import { Session, LensIndex } from "./home.tsx";
import { draftWholePath, parseDraftEntry, DraftOutline, DraftWholePanel, DraftEntryPanel, DraftSheet } from "./draft.tsx";
import { useRaised, RaisedSheet, BringKey, useHeldLook, StopLook, Look } from "./weighing.tsx";
import { Face, faceFrom, faceTitle, viewsListPath, questionsListPath, lensesListPath, GatherRoot, remotesListPath, RemotesFace, ViewsFace, parseGuess, QuestionsFace, GuessPanel } from "./gathering.tsx";

// panels

/**
 * The panels to the right of panel 1, from the address: `p`, a list of the pages' paths
 * on the site, as the router writes a list (JSON) and reads it back.
 */
export function stackFrom(search: unknown): string[] {
  const p = (search as { p?: unknown } | undefined)?.p;
  return Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : typeof p === "string" ? [p] : [];
}

/** The session's address with these panels open. */
export function stackHref(pathname: string, stack: string[], face: Face = "session", raised: string[] = []): string {
  const q = [
    ...(face !== "session" ? [`face=${face}`] : []),
    ...(stack.length ? [`p=${encodeURIComponent(JSON.stringify(stack))}`] : []),
    ...(raised.length ? [`r=${encodeURIComponent(JSON.stringify(raised))}`] : []),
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
}

/** Everything about a column, from its path. A new kind of column is one entry here. */
export function kindOf(path: string): Kind {
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const draftTitle = (r: Read) => r.draft ? text(r.draft, "title") : undefined;
  if (path === "@draft") return { render: (site) => <DraftSheet site={site} />, needsDraft: true, title: (r) => draftTitle(r) ? `Draft: ${draftTitle(r)}` : "The draft", record: "/draft/" };
  if (path === draftWholePath) return { render: (site) => <DraftWholePanel site={site} />, title: () => "The draft as a whole", record: "/draft/" };
  if (path === viewsListPath) return { render: () => <ViewsFace />, title: () => "Views" };
  if (path === questionsListPath) return { render: () => <QuestionsFace />, title: () => "Open questions" };
  if (path === lensesListPath) return { render: () => <LensIndex compact />, title: () => "Lenses" };
  if (path === remotesListPath) return { render: () => <RemotesFace />, title: () => "Remotes" };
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
          <PageBody page={q.data.page} plain={q.data.page.kind === "home"} />
        </div>
      </PageContext.Provider>
    );
  }
  return (
    <PageContext.Provider value={contextFor(site, page, q.data.page, true, search ? `?${search}` : "")}>
      <div ref={ref} className="space-y-4">
        <PageBody page={q.data.page} />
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

export function Panel({ index, title, current, onFocus, onClose, children, tools }: {
  index: number;
  title: string;
  /** The panel keys act in. */
  current: boolean;
  onFocus: () => void;
  onClose?: () => void;
  children: ReactNode;
  tools?: ReactNode;
}) {
  return (
    <section
      className={`flex h-full w-[calc(50%-0.5rem)] flex-none flex-col overflow-hidden rounded-lg bg-white shadow-lg ring-1 ${current ? "ring-ground-edge" : "ring-ground-line"}`}
      data-panel={index}
      data-panel-current={current ? "" : undefined}
      onMouseDown={onFocus}
    >
      <div
        className={`flex items-baseline gap-2 border-b px-4 py-1 text-label ${
          current ? "border-ground-line bg-ground-strong text-ground-ink" : "border-ground-line bg-ground-soft text-ground-ink-soft"
        }`}
      >
        <span className="truncate">{title}</span>
        <span className="ml-auto flex shrink-0 gap-2">
          {tools}
          {onClose && <button type="button" className="hover:text-ink" onClick={onClose} title="Close this panel"><Icon name="close" /></button>}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4" data-panel-scroll>{children}</div>
    </section>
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
  const [raised, setRaised] = useRaised();
  // The trail (wincey): column 0 is the root (the draft, the lens, a face), and each later column
  // is what the one before it opened, half the width each, the row scrolling to the current one.
  // Opening from a column drops whatever was right of it; h/l walk the trail.
  const columns = stack.length + 1;
  const second = stack.length ? stack[stack.length - 1] : undefined;
  const [current, setCurrent] = useState(columns - 1);
  useEffect(() => setCurrent(columns - 1), [columns, second]);
  const openFrom = (column: number) => (path: string) => {
    setStack([...stack.slice(0, column), path]);
    setCurrent(column + 1);
  };
  const open = openFrom(0);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.querySelector(`[data-panel="${current}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [current, columns]);
  // 0, or the status line's button: back to the root and the column it opened first.
  const backToStart = () => {
    if (raised.length) setRaised([]);
    setStack(stack.slice(0, 1));
    setCurrent(stack.length ? 1 : 0);
  };
  // Arriving at the panels, the cursor lands in the current one, on its first stop.
  useEffect(() => landSoon(), []);
  useEffect(() => {
    keys.setPanels({
      move: (d) => {
        if (raised.length) return;
        setCurrent(Math.max(0, Math.min(columns - 1, current + d)));
      },
      close: () => {
        if (raised.length) return (setRaised(raised.slice(0, -1)), true);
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
  const first = face === "draft" && draft ? `Draft: ${text(draft, "title")}` : face !== "session" ? faceTitle[face] : focus ? `Session: ${lensTitle}` : "No session";
  // The status line says where you are on the trail, with the copy, the record and, past the
  // second column, the way back (wincey). The panels' titles say only what each is.
  const whereNow = current === 0 ? first : steps[current - 1]?.label;
  useEffect(() => {
    const record = current > 0 ? cols[current - 1]?.record : undefined;
    setWhere(whereNow
      ? { text: `${current + 1} of ${columns} · ${whereNow}`, copy: () => trailText(first, steps.slice(0, current)), record, home: columns > 2 ? backToStart : undefined }
      : undefined);
    return () => setWhere(undefined);
  }, [whereNow, current, columns, stack.join("|")]);

  const [looking, setLooking] = useHeldLook(ctx.site, (path) => setRaised([...raised, path]));
  const up = raised.length > 0 || keys.libraryOpen;
  return (
    <div className="-mx-6 flex h-[calc(100vh-2.6rem)] flex-col">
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
        <PanelContext.Provider value={{ open, next: second }}>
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
      {stack.map((path, i) => (
        <Panel
          key={`${i}:${path}`}
          index={i + 1}
          title={steps[i]?.label ?? titles[i]}
          current={!up && current === i + 1}
          onFocus={() => setCurrent(i + 1)}
          onClose={() => setStack(stack.slice(0, i))}
        >
          <PanelContext.Provider value={{ open: openFrom(i + 1), next: stack[i + 1] }}>
            <PanelPage site={ctx.site} path={path} />
          </PanelContext.Provider>
        </Panel>
      ))}
      {!stack.length && (
        <div className="flex w-[calc(50%-0.5rem)] flex-none items-center justify-center rounded-lg border border-dashed border-stone-400 text-detail text-ink-soft">
          enter on a line opens it here
        </div>
      )}
    </div>
    {focus && current > 0 && second && !raised.length && (
      <BringKey key={second} site={ctx.site} path={second} focus={focus} />
    )}
    {raised.length > 0 && <RaisedSheet site={ctx.site} trail={raised} setTrail={setRaised} focus={focus} />}
    {looking && ("path" in looking
      ? <Look site={ctx.site} path={looking.path} focus={focus} />
      : <StopLook stop={looking.stop} pinned={looking.pinned} onClose={() => setLooking(undefined)} />)}
    </div>
  );
}
