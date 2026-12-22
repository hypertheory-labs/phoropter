// The home is the session (matelasse, revisiting corduroy). With no focus, one question:
// what do you want to work on? With one, panel 1 is the focus lens, always (organza), and
// its item opens to the right: that's the ground, what you're shaping. What you weigh is
// raised over it in one sheet, its trail in the address: the draft, the library's rows,
// links followed out of the lens's item.

import { asStop, act } from "../app/stops.ts";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { pageQuery } from "../app/api.ts";
import { HyperLink, PageContext, PanelContext, usePageContext } from "../app/links.tsx";
import { contextFor, PageBody } from "../app/PageView.tsx";
import { landSoon, useKeys } from "../app/keys.tsx";
import { all, has, type Item, items, text } from "../microdata/microdata.ts";
import { resolvePath } from "../lens/resolve.ts";
import { useViews } from "../lens/views.ts";
import { GenericItem } from "./generic.tsx";
import {
  lensFileAt,
  LensItemPanel,
  LensOutline,
  lensPath,
  LensView,
  NewLens,
  OutlineRow,
  smallChip,
  parseItemPanel,
  parseParagraphPanel,
  ParagraphPanel,
  parseWholePanel,
  WholePanel,
  parseTouchesPanel,
  post,
  TouchesPanel,
  useLensList,
  useLensText,
} from "./lenses.tsx";
import { register, type RendererProps } from "./registry.tsx";
import { bodyOf, BodyPart, DocWhole } from "./phoropter.tsx";
import { ItemView } from "./registry.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { kindLook } from "./marks.tsx";
import { setWhere } from "../app/status.ts";
import { type Step, stepOf, trailText } from "../app/trail.ts";
import { Icon } from "../app/Icon.tsx";
import { HistoryButton } from "../app/zoom.tsx";

const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-label text-ink-soft hover:bg-stone-100";
const primary = "rounded bg-stone-800 px-2 py-0.5 text-label text-white hover:bg-stone-700 disabled:opacity-50";
const heading = "text-label font-semibold uppercase tracking-wide text-ink-faint";

/** The floor showing between panels (Niri's gap), and around them. */
const gap = 8;

// the focus

/** A new focus is a new session: the panels close, and the home opens on it (Jeff). */
export function useSetFocus() {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (file: string | null) => (await post({ action: "focus", file })).file as string | null,
    onSuccess: (file) => {
      client.setQueryData(["focus"], file);
      client.invalidateQueries({ queryKey: ["page", "local"] });
      router.navigate({ href: "/s/" });
    },
  });
}

/** Leaving the session (tammy, barege): asks by name, since the focus is what the agent reads,
 * then drops it and lands on the doors. The status line's "leave" and `space l` both run it. */
export function useLeaveSession(): (focus: string) => Promise<void> {
  const client = useQueryClient();
  const router = useRouter();
  return async (focus) => {
    const name = focus.replace(/^.*\//, "").replace(/\.md$/, "");
    if (!confirm(`Leave the session "${name}"? The focus is dropped, and the agent sees no session.`)) return;
    await post({ action: "focus", file: null });
    client.setQueryData(["focus"], null);
    client.invalidateQueries({ queryKey: ["page", "local"] });
    router.navigate({ href: "/s/" });
  };
}

// no session yet

function Start({ embedded }: { embedded?: boolean } = {}) {
  const keys = useKeys();
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [direction, setDirection] = useState("");
  // The home opens in Normal, not Insert (wadmal): `i` goes into the box, as in vim.
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "i" || e.ctrlKey || e.metaKey || e.altKey || typingNow() || keys.libraryOpen) return;
      if (document.querySelector("[data-sheet], [data-zoom]")) return;
      e.preventDefault();
      box.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const begin = useMutation({
    mutationFn: async () => {
      const created = await post({ action: "create", name, intro: direction });
      await post({ action: "focus", file: created.file });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["focus"] });
      client.invalidateQueries({ queryKey: ["page", "local"] });
    },
  });
  const form = (
    <form
      className={embedded ? "space-y-3" : "mx-auto mt-16 max-w-2xl space-y-3 rounded-lg bg-white p-6 shadow-lg ring-1 ring-stone-300"}
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) begin.mutate();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && name.trim()) begin.mutate();
        // esc leaves the box and keeps what you typed, so the leader keys work (brocade's rule).
        if (e.key === "Escape") (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      {!embedded && <h1 className="text-title font-semibold">What do you want to work on?</h1>}
      <p className="text-label text-ink-faint">{embedded ? "1 or i to write here" : "i to write here · space e the library"}</p>
      <textarea
        ref={box}
        value={direction}
        onChange={(e) => setDirection(e.target.value)}
        rows={3}
        placeholder="Where we're heading, in a sentence or two: “here's where I'd like to head today”."
        className="w-full rounded border border-stone-300 bg-white p-2"
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="A short name for the session's lens"
        className="w-full rounded border border-stone-300 bg-white px-2 py-1"
      />
      {begin.error && <p className="text-label text-rose-700">{begin.error.message}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" className={primary} disabled={begin.isPending || !name.trim()}>Start the session</button>
        {!embedded && (
          <span className="text-detail text-ink-faint">
            or pick a lens in the{" "}
            <button type="button" className="text-sky-800 underline" onClick={() => keys.setLibraryOpen(true)}>library</button>
            {" "}(<kbd>space e</kbd>)
          </span>
        )}
      </div>
    </form>
  );
  return embedded ? form : <div className="-mx-6 h-[calc(100vh-2.6rem)] overflow-y-auto bg-stone-300 p-2">{form}</div>;
}

// the doors (tammy): with no draft and no focus, choose your adventure

function Door({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg bg-white p-5 shadow-lg ring-1 ring-stone-300" data-door={n}>
      <h2 className="flex items-baseline gap-2 text-heading font-semibold">
        <kbd className="rounded border border-stone-300 px-1.5 font-mono text-label text-ink-soft">{n}</kbd>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Every lens, one line each; enter or a click makes it the focus, which opens the session. */
function LensDoor() {
  const list = useLensList();
  const setFocus = useSetFocus();
  const lenses = list.data?.lenses ?? [];
  if (list.isPending) return <p className="text-detail text-ink-faint">Reading your lenses…</p>;
  if (!lenses.length) return <p className="text-detail text-ink-faint">No lenses yet: make one with the first door.</p>;
  return (
    <ul className="text-detail">
      {lenses.map((l) => (
        <li key={l.file} {...asStop}>
          <button
            type="button"
            {...act("open")}
            data-lens-door
            onClick={() => setFocus.mutate(l.file)}
            className="flex w-full flex-col rounded px-2 py-1 text-left hover:bg-stone-200/60 focus:bg-stone-200/60 focus:outline-none"
          >
            <span>
              <span className="font-medium">{l.title}</span>
              <span className="ml-2 text-label text-ink-faint">{l.count} items</span>
            </span>
            {l.direction && <span className="line-clamp-2 text-label text-ink-soft">{l.direction}</span>}
          </button>
        </li>
      ))}
      {setFocus.error && <p className="text-label text-rose-700">{setFocus.error.message}</p>}
    </ul>
  );
}

function Doors() {
  const router = useRouter();
  const keys = useKeys();
  const gather = () => router.navigate({ href: stackHref("/s/", [], "gathering") });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typingNow() || keys.libraryOpen) return;
      if (document.querySelector("[data-sheet], [data-zoom]")) return;
      if (e.key === "1") {
        e.preventDefault();
        document.querySelector<HTMLTextAreaElement>("[data-door='1'] textarea")?.focus();
      } else if (e.key === "2") {
        e.preventDefault();
        document.querySelector<HTMLButtonElement>("[data-lens-door]")?.focus();
      } else if (e.key === "3") {
        e.preventDefault();
        gather();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  return (
    <div className="-mx-6 h-[calc(100vh-2.6rem)] overflow-y-auto bg-stone-300 p-2">
      <div className="mx-auto mt-10 max-w-2xl space-y-4">
        <h1 className="text-title font-semibold">Choose your adventure</h1>
        <Door n={1} title="A new focus">
          <Start embedded />
        </Door>
        <Door n={2} title="A lens you have">
          <LensDoor />
        </Door>
        <Door n={3} title="Go gathering">
          <p className="text-detail text-ink-soft">
            Dig through the views, plans, questions, lenses and code for something worth focusing on.
          </p>
          <button type="button" className={primary} onClick={gather}>Go gathering</button>
        </Door>
      </div>
    </div>
  );
}

/** An old face address (`?face=views`, `?face=questions`): gathering, with that list open. */
function OldFace({ face }: { face: "views" | "questions" }) {
  const router = useRouter();
  useEffect(() => {
    router.navigate({ href: stackHref("/s/", [face === "views" ? viewsListPath : questionsListPath], "gathering"), replace: true });
  }, [face]);
  return null;
}

// the draft (tussah, raised by organza): its outline in the sheet, each entry answered further in

/** The draft as a whole's panel address: its facts and acts, never its entries (drugget). */
const draftWholePath = "@draftwhole";

/** A draft entry's panel address: `@draft/<entry id>`. */
const draftEntryPath = (id: string) => `@draft/${id}`;
const parseDraftEntry = (path: string) => /^@draft\/(.+)$/.exec(path)?.[1];

interface DraftLine {
  entry: Item;
  prompts: Item[];
  notes: number;
}

/** The draft's entries, each with the prompts after it and how many notes quote it. */
function draftLines(draft: Item): { lines: DraftLine[]; wholePrompts: Item[]; wholeNotes: number } {
  const lines: DraftLine[] = [];
  const wholePrompts: Item[] = [];
  let wholeNotes = 0;
  for (const v of bodyOf(draft)) {
    const last = lines[lines.length - 1];
    if (v.name === "entry") lines.push({ entry: v.item, prompts: [], notes: 0 });
    else if (v.name === "prompt") (last ? last.prompts : wholePrompts).push(v.item);
    else if (last) last.notes++;
    else wholeNotes++;
  }
  return { lines, wholePrompts, wholeNotes };
}

function promptsSaid(prompts: Item[]): string {
  if (!prompts.length) return "";
  const open = prompts.filter((p) => !has(p, "answer")).length;
  return open ? `${open} ${open === 1 ? "prompt" : "prompts"} open` : "answered";
}

/** A prompt let pass on purpose, its fallback standing: the agreement's "**Skipped.**". */
const fallbackStands = (p: Item) => /^\s*Skipped\./.test(all(p, "answer")[0]?.element.textContent ?? "");

/**
 * What an entry asks of you, marked so it can't be skimmed past, and once you've attended
 * to it, marked so you can see you did: answered, or the fallback left to stand (Jeff).
 */
const asks = (prompts: Item[]) => {
  if (!prompts.length) return null;
  const open = prompts.filter((p) => !has(p, "answer")).length;
  if (open) {
    return <span className="ml-2 rounded bg-violet-200 px-1.5 py-0.5 text-label font-semibold text-violet-900">? {open === 1 ? "asks you" : `asks you ${open}`}</span>;
  }
  const stood = prompts.every(fallbackStands);
  return <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-label text-emerald-800">✓ {stood ? "fallback stands" : "answered"}</span>;
}

function DraftOutline({ draft, focus, focusTitle }: { draft: Item; focus?: string; focusTitle: string }) {
  const { lines, wholePrompts, wholeNotes } = draftLines(draft);
  const intro = all(draft, "intro")[0];
  return (
    <div className="space-y-4">
      <p className={heading}>The draft: the agent's proposal, waiting on you</p>
      <ul>
        <OutlineRow to={draftWholePath}>
          <span className="text-heading font-semibold">{text(draft, "title")}</span>
          {(wholePrompts.length > 0 || wholeNotes > 0) && (
            <span className="ml-2 text-label text-ink-faint">
              {[promptsSaid(wholePrompts), wholeNotes ? `${wholeNotes} on the whole` : ""].filter(Boolean).join(" · ")}
            </span>
          )}
        </OutlineRow>
      </ul>
      {intro && <SafeHtml element={intro.element} className="line-clamp-4 text-ink-soft" />}
      <ul className="text-detail">
        {lines.map(({ entry, prompts, notes }) => {
          const kind = text(entry, "kind") ?? "";
          const said = notes ? `${notes} ${notes === 1 ? "note" : "notes"}` : "";
          return (
            <OutlineRow
              key={entry.element.id}
              to={draftEntryPath(entry.element.id)}
              chip={smallChip(kind, kindLook(kind))}
              hint={said}
            >
              {text(entry, "title")}
              {asks(prompts)}
            </OutlineRow>
          );
        })}
      </ul>
      {focus && (
        <div className="border-t border-stone-200 pt-2 text-detail">
          <p className="mb-0.5 text-label font-semibold uppercase tracking-wide text-ink-faint">Answering the session</p>
          <ul>
            <OutlineRow to={lensPath(focus)}>{focusTitle}</OutlineRow>
          </ul>
        </div>
      )}
    </div>
  );
}

/** The draft as a whole, in panel 2: what's done to the whole of it, and what it is. */
function DraftWholePanel({ site }: { site: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  const page = q.data?.page;
  if (!page?.main || page.kind !== "draft") return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  return (
    <PageContext.Provider value={contextFor(site, "draft/", page, true)}>
      <p className="mb-2 text-label font-semibold uppercase tracking-wide text-ink-faint">The draft as a whole</p>
      <p className="mb-3 font-mono text-label text-ink-faint">drafts/plan.draft.md · its notes, drafts/plan.draft.notes.md</p>
      <DocWhole item={page.main} />
    </PageContext.Provider>
  );
}

/** One entry of the draft, answered: the entry, its prompts and the notes on it, as the draft's page draws them. */
function DraftEntryPanel({ site, id }: { site: string; id: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  const page = q.data?.page;
  if (!page?.main || page.kind !== "draft") return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  const body = bodyOf(page.main);
  const at = body.findIndex((v) => v.name === "entry" && v.item.element.id === id);
  if (at < 0) return <p className="text-detail text-rose-700">That entry isn't in the draft anymore.</p>;
  const end = body.findIndex((v, i) => i > at && v.name === "entry");
  const part = body.slice(at, end < 0 ? body.length : end);
  // What's asked of you comes first, the entry under it for context (Jeff: "top of entry").
  const asked = part.filter((v) => v.name === "prompt" && !has(v.item, "answer"));
  const rest = part.filter((v) => !asked.includes(v));
  return (
    <PageContext.Provider value={contextFor(site, "draft/", page, true)}>
      <div className="space-y-3">
        <p className="text-label text-ink-faint">
          In the draft, <HyperLink href="/draft/" className="text-sky-800 hover:underline">{text(page.main, "title")}</HyperLink>:
        </p>
        {asked.length > 0 && (
          <section className="-mx-1 space-y-2 rounded-lg border-2 border-violet-400 bg-violet-100/60 p-2">
            <p className="text-label font-semibold uppercase tracking-wide text-violet-900">
              {asked.length === 1 ? "Asked of you" : `${asked.length} asked of you`}
            </p>
            {asked.map((v, i) => <div key={i} className="[&>div>div]:ml-0"><BodyPart v={v} /></div>)}
            <p className="text-label text-violet-900/80">The decision it's about, below.</p>
          </section>
        )}
        {rest.map((v, i) => <BodyPart key={i} v={v} />)}
      </div>
    </PageContext.Provider>
  );
}

// weighing (the raised-layer scratch): what's put in front of you to weigh is drawn raised, in one
// sheet, over a ground that's out of play; the lens you're shaping is the ground.

/** The ground, out of play while something is raised: dimmed, a little blurred and greyed. */
export function Backdrop({ onClick, passive }: { onClick?: () => void; passive?: boolean }) {
  return (
    <div
      className={`fixed inset-0 z-30 bg-stone-900/45 backdrop-blur-[2px] backdrop-grayscale-[70%] ${passive ? "pointer-events-none" : ""}`}
      onClick={onClick}
    />
  );
}

/** The one sheet every weighing is drawn in: the library's results, the held look, the draft, a followed link. */
export function Sheet({ label = "weighing", trail, hints, wide, passive, z = "z-40", children }: {
  label?: string;
  trail: string[];
  hints: ReactNode;
  wide?: boolean;
  passive?: boolean;
  z?: string;
  children: ReactNode;
}) {
  return (
    <div className={`pointer-events-none fixed inset-0 ${z} flex justify-center p-6 pt-12`}>
      <div
        className={`${passive ? "" : "pointer-events-auto"} flex max-h-full ${wide ? "w-[min(110rem,100%)]" : "w-[48rem] max-w-full"} flex-col self-start overflow-clip rounded-lg border border-ground-edge bg-white shadow-2xl`}
        data-sheet
      >
        <p className="flex shrink-0 items-baseline gap-2 border-b border-ground-line bg-ground-strong px-4 py-1.5 text-label text-ground-ink">
          <span className="shrink-0 font-semibold">{label}</span>
          <span className="min-w-0 truncate">{trail.join(" › ")}</span>
          <span className="ml-auto shrink-0 text-ground-ink/80">{hints}</span>
        </p>
        {children}
      </div>
    </div>
  );
}

type Bring = { plan: string; entry?: { kind: string; title: string } } | { reference: string };

/** What bringing a page (and the entry its `#hash` names) into a lens would append. */
function bringFor(data: Awaited<ReturnType<NonNullable<ReturnType<typeof pageQuery>["queryFn"]>>> | undefined, hash?: string): Bring | undefined {
  const main = data?.page.main;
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
function useBring(site: string, path: string, focus?: string) {
  const client = useQueryClient();
  const [said, setSaid] = useState<string | undefined>();
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const bringable = (p: string) => !!focus && !p.startsWith("@") && !lensFileAt(p);
  const q = useQuery({ ...pageQuery(site, page), enabled: bringable(page) });
  const main = q.data?.page.main;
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

/** The path the entry under the cursor, inside the sheet, links to on this site. */
function cursorPath(site: string, within = "[data-sheet]"): string | undefined {
  const a = document.querySelector<HTMLAnchorElement>(`${within} .key-cursor a[href]`);
  const href = a?.getAttribute("href");
  const onSite = "/s/";
  return href?.startsWith(onSite) ? href.slice(onSite.length) : undefined;
}

/** The raised trail, kept in the address as `r`, as the panels are in `p`. */
export function raisedFrom(search: unknown): string[] {
  const r = (search as { r?: unknown } | undefined)?.r;
  return Array.isArray(r) ? r.filter((x): x is string => typeof x === "string") : typeof r === "string" ? [r] : [];
}

function useRaised(): [string[], (next: string[]) => void] {
  const router = useRouter();
  const location = useLocation();
  return [
    raisedFrom(location.search),
    (next) => router.navigate({ href: stackHref(location.pathname, stackFrom(location.search), faceFrom(location.search), next) }),
  ];
}

const typingNow = () => {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement | null)?.isContentEditable;
};

/** What you're weighing, raised: a link followed out of the work, a library row, the draft. `esc` steps back. */
function RaisedSheet({ site, trail, setTrail, focus }: { site: string; trail: string[]; setTrail: (t: string[]) => void; focus?: string }) {
  const titles = useColumns(site, trail).map((c) => c.title);
  const keys = useKeys();
  const top = trail[trail.length - 1];
  const b = useBring(site, top, focus);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typingNow() || document.querySelector("[data-zoom]") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setTrail(trail.slice(0, -1));
      } else if (e.key === "a" && !e.shiftKey && focus) {
        e.preventDefault();
        b.run(cursorPath(site));
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const back = trail.length > 1 ? "esc back" : keys.libraryOpen ? "esc back to the library" : "esc back to the lens";
  return (
    <>
      <Backdrop onClick={() => setTrail([])} />
      <Sheet trail={titles} hints={b.said ?? [focus ? "a brings it (or the entry under the cursor) into the session" : "", "hold shift to look", back].filter(Boolean).join(" · ")}>
        <div className="min-h-0 flex-1 overflow-y-auto p-4" data-panel-scroll data-panel-current>
          <PanelContext.Provider value={{ open: (p) => setTrail([...trail, p]) }}>
            <PanelPage key={top} site={site} path={top} />
          </PanelContext.Provider>
        </div>
      </Sheet>
    </>
  );
}

/**
 * `a` in the panels (wadmal), as in the sheet: brings the stop under the cursor into the
 * session, or with no link of its own, the panel's page. Panel 1 is the lens already.
 */
function BringKey({ site, path, focus }: { site: string; path: string; focus: string }) {
  const b = useBring(site, path, focus);
  const keys = useKeys();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "a" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || typingNow() || keys.libraryOpen) return;
      if (document.querySelector("[data-sheet], [data-zoom], [data-pinned]")) return;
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

/** The draft, raised: its outline, each entry opening further into the sheet. */
function DraftSheet({ site }: { site: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  const main = q.data && q.data.status < 400 && q.data.page.kind === "draft" ? q.data.page.main : undefined;
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  if (!main) return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  return <DraftOutline draft={main} focusTitle="" />;
}

// the held look (tussah): while shift is held, what a link names, over the panels; let go and it's gone

/** The link a look is of: the one under the pointer, else the first link of the entry under the cursor. */
function lookTarget(pointer: { x: number; y: number } | undefined): HTMLAnchorElement | undefined {
  const under = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLAnchorElement>("a[href]");
  if (under) return under;
  return document.querySelector<HTMLAnchorElement>(".key-cursor a[href]") ?? undefined;
}

/** What a held shift looks at: a page the link names, or, with no link, the stop itself, wide. */
type Looked = { path: string } | { stop: HTMLElement; pinned?: boolean };

/** The stop under the pointer, else the cursor's. */
function stopTarget(pointer: { x: number; y: number } | undefined): HTMLElement | undefined {
  const under = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>("[data-panel] [data-entry-block]");
  return under ?? document.querySelector<HTMLElement>("[data-panel] .key-cursor") ?? undefined;
}

/** A held look; `P` while looking pins it, and a pinned look is weighed: a page is raised in
 * the sheet, a stop stays until `esc` (zibeline). */
function useHeldLook(site: string, raise: (path: string) => void): [Looked | undefined, (l: Looked | undefined) => void] {
  const [looking, setLookingRaw] = useState<Looked | undefined>();
  const now = useRef<Looked | undefined>(undefined);
  const setLooking = (l: Looked | undefined) => {
    now.current = l;
    setLookingRaw(l);
  };
  const pinned = () => !!now.current && "pinned" in now.current && !!now.current.pinned;
  const pointer = useRef<{ x: number; y: number } | undefined>(undefined);
  const raiseNow = useRef(raise);
  raiseNow.current = raise;
  useEffect(() => {
    // Whichever moved last, the pointer or the keys, says what shift looks at (zibeline).
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.key !== "Shift") pointer.current = undefined;
      if (e.key === "P" && now.current && !pinned()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const l = now.current;
        if ("path" in l) {
          setLooking(undefined);
          raiseNow.current(l.path);
        } else setLooking({ stop: l.stop, pinned: true });
        return;
      }
      if (pinned()) return;
      if (e.key !== "Shift" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      // A capital letter in a note is never a look.
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement | null)?.isContentEditable) return;
      if (document.querySelector("[data-zoom]")) return;
      const a = lookTarget(pointer.current);
      const href = a?.getAttribute("href") ?? "";
      const onSite = "/s/";
      if (href.startsWith(onSite)) return setLooking({ path: href.slice(onSite.length) });
      // Nothing on the site to look at: the stop itself, in the wide sheet (zibeline).
      if (document.querySelector("[data-sheet]")) return;
      const stop = stopTarget(pointer.current);
      if (stop) setLooking({ stop });
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === "Shift" && !pinned()) setLooking(undefined);
    };
    const away = () => !pinned() && setLooking(undefined);
    addEventListener("mousemove", onMove);
    addEventListener("keydown", onDown);
    addEventListener("keyup", onUp);
    addEventListener("blur", away);
    return () => {
      removeEventListener("mousemove", onMove);
      removeEventListener("keydown", onDown);
      removeEventListener("keyup", onUp);
      removeEventListener("blur", away);
    };
  }, [site]);
  return [looking, setLooking];
}

/** A look at a stop itself, wide: a copy of what's drawn, with nothing in it the keys could press. */
function StopLook({ stop, pinned, onClose }: { stop: HTMLElement; pinned?: boolean; onClose: () => void }) {
  const into = useRef<HTMLDivElement>(null);
  // Pinned, it's weighed: j/k and ctrl+d/u scroll it, esc puts it away.
  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => {
      const pane = into.current;
      if (!pane) return;
      const half = pane.clientHeight / 2;
      const by = e.key === "Escape" ? 0
        : e.ctrlKey && e.key === "d" ? half : e.ctrlKey && e.key === "u" ? -half
        : !e.ctrlKey && e.key === "j" ? 80 : !e.ctrlKey && e.key === "k" ? -80 : undefined;
      if (by === undefined) return;
      e.preventDefault();
      if (e.key === "Escape") onClose();
      else pane.scrollBy({ top: by, behavior: "smooth" });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const copy = stop.cloneNode(true) as HTMLElement;
    for (const el of [copy, ...copy.querySelectorAll<HTMLElement>("*")]) {
      for (const a of ["data-entry-block", "data-key-action", "data-page-actions", "data-panel", "data-panel-scroll", "id", "tabindex"]) el.removeAttribute(a);
      el.classList.remove("key-cursor", "key-target");
    }
    into.current?.replaceChildren(copy);
  }, [stop]);
  const said = (stop.innerText ?? "").trim().split("\n")[0].slice(0, 90);
  return (
    <>
      <Backdrop passive={!pinned} onClick={pinned ? onClose : undefined} />
      <Sheet
        label={pinned ? "weighing" : "looking"}
        passive={!pinned}
        wide
        z="z-50"
        trail={[said]}
        hints={pinned ? "j/k, ctrl+d/u scroll · esc back" : "P pins it · let go of shift to put it away"}
      >
        <div className="max-h-full overflow-auto p-6" data-look={pinned ? undefined : ""} data-pinned={pinned ? "" : undefined} ref={into} />
      </Sheet>
    </>
  );
}

/** What a look shows: the page, scrolled to what the link names; shift+a brings it into the session. */
function Look({ site, path, focus }: { site: string; path: string; focus?: string }) {
  const b = useBring(site, path, focus);
  // The look reads its own page: bringing in reads only with a focus, and a look needs none.
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const q = useQuery({ ...pageQuery(site, page), enabled: !page.startsWith("@") && !lensFileAt(page) });
  const main = q.data?.page.main;
  const entry = main && hash ? items(main, "entry").find((e) => e.element.id === decodeURIComponent(hash)) : undefined;
  useEffect(() => {
    if (!b.can) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "A" || !e.shiftKey || e.repeat) return;
      e.preventDefault();
      b.run();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const raisedAlready = !!document.querySelector("[data-sheet]");
  return (
    <>
      {!raisedAlready && <Backdrop passive />}
      <Sheet
        label="looking"
        passive
        z="z-50"
        trail={[path]}
        hints={b.said ?? (b.can ? "shift+a brings it into the session · let go of shift to put it away" : "let go of shift to put it away")}
      >
        <div className="max-h-full overflow-hidden p-4" data-look>
          {!main && <p className="text-detail text-ink-faint">{q.isError ? `Couldn't read ${page}.` : "Reading…"}</p>}
          {main && q.data && (
            <PageContext.Provider value={contextFor(site, page, q.data.page, true)}>
              {entry ? <ItemView name="entry" item={entry} /> : <PageBody page={q.data.page} />}
            </PageContext.Provider>
          )}
        </div>
      </Sheet>
    </>
  );
}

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

function useStack(): [string[], (next: string[]) => void] {
  const router = useRouter();
  const location = useLocation();
  const stack = stackFrom(location.search);
  const face = faceFrom(location.search);
  return [stack, (next) => router.navigate({ href: stackHref(location.pathname, next, face) })];
}

// panel kinds (calendered): what a column is, read once from its path

interface Read {
  draft?: Item;
  page?: Item;
}

interface Kind {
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
function kindOf(path: string): Kind {
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const draftTitle = (r: Read) => r.draft ? text(r.draft, "title") : undefined;
  if (path === "@draft") return { render: (site) => <DraftSheet site={site} />, needsDraft: true, title: (r) => draftTitle(r) ? `Draft: ${draftTitle(r)}` : "The draft", record: "/draft/" };
  if (path === draftWholePath) return { render: (site) => <DraftWholePanel site={site} />, title: () => "The draft as a whole", record: "/draft/" };
  if (path === viewsListPath) return { render: () => <ViewsFace />, title: () => "Views" };
  if (path === questionsListPath) return { render: () => <QuestionsFace />, title: () => "Open questions" };
  if (path === lensesListPath) return { render: () => <LensIndex compact />, title: () => "Lenses" };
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
function PanelPage({ site, path }: { site: string; path: string }) {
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
  return (
    <PageContext.Provider value={contextFor(site, page, q.data.page, true, search ? `?${search}` : "")}>
      <div ref={ref} className="space-y-4">
        <PageBody page={q.data.page} />
      </div>
    </PageContext.Provider>
  );
}

interface Column {
  title: string;
  step: Step;
  record?: string;
}

/** Each column's title, step and record, from one set of queries: the draft when a column needs
 * it, and the page for each column that is one. Nothing but a page's column reads a page's cache. */
function useColumns(site: string, stack: string[]): Column[] {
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

function Panel({ index, title, current, onFocus, onClose, children, tools }: {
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

function Panels({ focus, draft, face }: { focus?: string; draft?: Item; face: Face }) {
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

// faces (grenadine): panel 1 holds the session, the views to tend, or the questions to sort

// Since tammy, views and questions are lists in gathering's first column; their faces only
// redirect there, so an old address still lands.
export type Face = "session" | "views" | "questions" | "draft" | "gathering";

export function faceFrom(search: unknown): Face {
  const f = (search as { face?: unknown } | undefined)?.face;
  return f === "views" || f === "questions" || f === "draft" || f === "gathering" ? f : "session";
}

const faceTitle: Record<Face, string> = { session: "Session", views: "Views to tend", questions: "Open questions", draft: "The draft", gathering: "Gathering" };

// gathering (tammy): the trail from the record's categories, each opening its list to the right

const viewsListPath = "@views";
const questionsListPath = "@questions";
const lensesListPath = "@lenses";

function GatherRoot() {
  const rows: [string, string, string][] = [
    [viewsListPath, "Views", "what we think now, last taken first, and how far behind each is"],
    ["plans/", "Plans", "every plan, newest first"],
    [questionsListPath, "Questions", "the open guesses, by plan"],
    [lensesListPath, "Lenses", "every lens, to read or make the focus"],
    ["files/", "Code", "each file plans point at"],
  ];
  return (
    <div className="space-y-3">
      <h1 className="text-heading font-semibold">What do you want to dig into?</h1>
      <ul className="text-detail">
        {rows.map(([to, label, hint]) => (
          <OutlineRow key={to} to={to} hint={hint}>
            <span className="font-medium">{label}</span>
          </OutlineRow>
        ))}
      </ul>
    </div>
  );
}


/** Every view, last taken first, each with how far behind it is and the plans that moved it. */
function ViewsFace() {
  const ctx = usePageContext();
  const { views, pending } = useViews(ctx.site);
  const takes = views.map((v) => v.at ?? "").filter(Boolean);
  const dated = useQuery({
    queryKey: ["commits", ...takes],
    queryFn: async (): Promise<{ commits: { sha: string; date: string }[] }> => {
      const res = await fetch("/api/commits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ shas: takes }),
      });
      return res.ok ? res.json() : { commits: [] };
    },
    enabled: takes.length > 0,
  });
  const dateOf = (sha?: string) => (sha && dated.data?.commits.find((c) => c.sha.startsWith(sha))?.date) ?? "";
  const sorted = [...views].sort((a, b) => dateOf(b.at).localeCompare(dateOf(a.at)));
  return (
    <div className="space-y-4">
      <h1 className="text-heading font-semibold">Views to tend</h1>
      <p className="text-detail text-ink-soft">
        What we think now, one facet each, last taken first. Behind means entries landed since the take that touch the view;
        whether we moved on or strayed is the retake's to say.
      </p>
      {pending && <p className="text-detail text-ink-faint">Reading the views…</p>}
      <ul className="text-detail">
        {sorted.map((v) => {
          const plans = [...new Set(v.sinceEntries.map((s) => /^plans\/([^/]+)\//.exec(s)?.[1]).filter(Boolean))];
          return (
            <div key={v.href} className="mb-1">
              <OutlineRow
                to={v.path}
                chip={smallChip("View", kindLook("View"))}
                hint={v.sinceEntries.length ? `${v.sinceEntries.length} since: ${plans.join(", ")}` : "up to date"}
                also={v.file && v.taken ? <HistoryButton file={v.file} taken={v.taken} /> : undefined}
              >
                <span className="font-medium">{v.title}</span>
              </OutlineRow>
              {/* which file it is, so a view named in talk is found by its name (fearnought) */}
              <p className="ml-12 font-mono text-label text-ink-faint">{v.path.replace(/\/$/, ".md")}</p>
              <p className="ml-12 line-clamp-2 text-label text-ink-faint">{v.sentence}</p>
            </div>
          );
        })}
      </ul>
    </div>
  );
}

/** A guess's panel address: `@guess/<its entry's path on the site>`. */
const guessPath = (path: string) => `@guess/${path}`;
const parseGuess = (path: string) => /^@guess\/(.+)$/.exec(path)?.[1];

/** The open guesses, under their plans, newest plan first. */
function QuestionsFace() {
  const ctx = usePageContext();
  const home = useQuery(pageQuery(ctx.site, ""));
  const plans = useQuery(pageQuery(ctx.site, "plans/"));
  const dateOf = new Map(
    (plans.data?.page.main ? items(plans.data.page.main, "plan") : []).map((p) => [text(p, "name"), text(p, "date") ?? ""]),
  );
  const guesses = home.data?.page.main ? items(home.data.page.main, "openGuess") : [];
  const byPlan = new Map<string, Item[]>();
  for (const g of guesses) {
    const plan = text(g, "plan") ?? "";
    byPlan.set(plan, [...(byPlan.get(plan) ?? []), g]);
  }
  const order = [...byPlan.keys()].sort((a, b) => (dateOf.get(b) ?? "").localeCompare(dateOf.get(a) ?? "") || b.localeCompare(a));
  return (
    <div className="space-y-4">
      <h1 className="text-heading font-semibold">Open questions</h1>
      <p className="text-detail text-ink-soft">
        Guesses the landed plans left open, under their plans, newest first. One can start a session.
      </p>
      {home.isPending && <p className="text-detail text-ink-faint">Reading…</p>}
      <div className="space-y-3 text-detail">
        {order.map((plan) => (
          <div key={plan}>
            <p className="mb-0.5 text-label font-semibold uppercase tracking-wide text-ink-faint">{plan}</p>
            <ul>
              {byPlan.get(plan)!.map((g, i) => (
                <OutlineRow key={i} to={guessPath(resolvePath("", text(g, "url") ?? ""))} chip={smallChip("Guess", kindLook("Guess"))}>
                  {text(g, "title")}
                </OutlineRow>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One open guess, as its plan draws it, and "start a session from this". */
function GuessPanel({ site, path }: { site: string; path: string }) {
  const [page, hash] = path.split("#");
  const q = useQuery(pageQuery(site, page));
  const client = useQueryClient();
  const router = useRouter();
  const [direction, setDirection] = useState("");
  const main = q.data?.page.main;
  const entry = main && hash ? items(main, "entry").find((e) => e.element.id === decodeURIComponent(hash)) : undefined;
  const start = useMutation({
    mutationFn: async () => {
      const title = text(entry!, "title") ?? "a question";
      const created = await post({ action: "create", name: title.length > 60 ? `${title.slice(0, 57)}…` : title, intro: direction });
      await post({ action: "append", lens: { file: created.file }, plan: text(main!, "file"), entry: { kind: "Guess", title } });
      await post({ action: "focus", file: created.file });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["focus"] });
      client.invalidateQueries({ queryKey: ["page", "local"] });
      router.navigate({ href: "/s/" });
    },
  });
  if (!q.data) return <p className="text-detail text-ink-faint">Reading…</p>;
  if (!entry) return <p className="text-detail text-rose-700">That guess isn't on its plan's page anymore.</p>;
  return (
    <div className="space-y-4">
      <PageContext.Provider value={contextFor(site, page, q.data.page, true)}>
        <p className="text-label text-ink-faint">
          In <HyperLink href={`/${page}`} className="text-sky-800 hover:underline">{text(main!, "name") ?? page}</HyperLink>:
        </p>
        <ItemView name="entry" item={entry} />
      </PageContext.Provider>
      <form
        className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/50 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          start.mutate();
        }}
      >
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">Start a session from this</p>
        <textarea
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          rows={3}
          placeholder="Where we'd head from this question, in a sentence or two."
          className="w-full rounded border border-stone-300 bg-white p-2 text-detail"
        />
        {start.error && <p className="text-label text-rose-700">{start.error.message}</p>}
        <button type="submit" className={primary} disabled={start.isPending}>Start the session</button>
        <span className="ml-2 text-label text-ink-faint">a lens holding this guess, made the focus</span>
      </form>
    </div>
  );
}

// the home

function Session({ item }: RendererProps) {
  const ctx = usePageContext();
  const face = faceFrom(useLocation({ select: (l) => l.search }));
  const list = useLensList();
  const draft = useQuery({ ...pageQuery(ctx.site, "draft/"), retry: false, enabled: !!ctx.local });
  if (!ctx.local) return <GenericItem item={item} />;
  if (list.isPending) return <p className="text-detail text-ink-faint">Reading your lenses…</p>;
  const focus = list.data?.focus;
  const draftItem = draft.data && draft.data.status < 400 && draft.data.page.kind === "draft" ? draft.data.page.main : undefined;
  // Old face addresses open gathering with their list (tammy).
  if (face === "views" || face === "questions") return <OldFace face={face} />;
  if (face === "gathering") return <Panels focus={focus ?? undefined} draft={draftItem} face="gathering" />;
  // A draft up is what you're dealing with: the home is the draft, in panel 1, answered in
  // panel 2, and the session's lens is one line of it (drugget).
  if (draftItem) return <Panels focus={focus ?? undefined} draft={draftItem} face="draft" />;
  if (!focus) return <Doors />;
  return <Panels focus={focus} face="session" />;
}

register("page:home", { id: "session", label: "the session", component: Session });

// every lens, at `lenses/`: the app's own list now

export function LensIndex({ compact }: { compact?: boolean } = {}) {
  const list = useLensList();
  const setFocus = useSetFocus();
  return (
    <div className={compact ? "space-y-3" : "max-w-3xl space-y-3 p-6"}>
      <h1 className="text-title font-semibold">Lenses</h1>
      <p className="text-detail text-ink-faint">
        From <code>drafts/lenses/</code>, last touched first. One is the focus: the session.
      </p>
      <ul className="space-y-2">
        {[...(list.data?.lenses ?? [])]
          .sort((a, b) => Number(a.dropAskedBy === list.data?.me) - Number(b.dropAskedBy === list.data?.me))
          .map((l) => (
          // Each lens a stop (drabbet): enter follows its title, into the next column in a trail,
          // and making it the focus is a button on the stop, which which-key numbers.
          <li key={l.file} {...asStop} className={`rounded p-2 ${l.file === list.data?.focus ? "bg-amber-50 ring-1 ring-amber-300" : ""}`}>
            <div className="flex flex-wrap items-baseline gap-2">
              <HyperLink href={`/${lensPath(l.file)}`} className="font-medium text-sky-800 hover:underline">{l.title}</HyperLink>
              <span className="text-label text-ink-faint">{l.count} items</span>
              {l.dropAskedBy
                ? (
                  <span className="rounded bg-rose-100 px-1.5 text-label text-rose-800">
                    {l.dropAskedBy === list.data?.me ? "asked to drop" : `${l.dropAskedBy} asks to drop`}
                  </span>
                )
                : l.waiting && <span className="rounded bg-amber-100 px-1.5 text-label text-amber-900">notes waiting</span>}
              {l.file === list.data?.focus
                ? <span className="rounded bg-amber-200 px-1.5 text-label font-semibold text-amber-900">focus</span>
                : <button type="button" className={button} onClick={() => setFocus.mutate(l.file)}>make this the focus</button>}
            </div>
            {l.direction && <p className="line-clamp-2 text-detail text-ink-soft">{l.direction}</p>}
          </li>
        ))}
      </ul>
      {setFocus.error && <p className="text-label text-rose-700">{setFocus.error.message}</p>}
      <NewLens />
    </div>
  );
}

// a new lens, in the palette now (tarpaulin)

/** "+ new lens": its name and where it's heading; by default it's the session from then on.
 * It lives in the palette now (tarpaulin), its form in the palette's own flow. */
export function NewLensButton({ onMade }: { onMade?: () => void } = {}) {
  const client = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [direction, setDirection] = useState("");
  const [session, setSession] = useState(true);
  const make = useMutation({
    mutationFn: async () => {
      const created = await post({ action: "create", name, intro: direction });
      if (session) await post({ action: "focus", file: created.file });
      return created.file as string;
    },
    onSuccess: (file) => {
      client.invalidateQueries({ queryKey: ["focus"] });
      client.invalidateQueries({ queryKey: ["page", "local"] });
      setOpen(false);
      setName("");
      setDirection("");
      onMade?.();
      router.navigate({ href: session ? "/s/" : `/s/${lensPath(file)}` });
    },
  });
  return (
    <span className="block">
      <button type="button" className={button} onClick={() => setOpen(!open)}><Icon name="new-lens" className="mr-1" />new lens</button>
      {open && (
        <form
          className="mt-2 space-y-2 rounded border border-stone-300 bg-white p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) make.mutate();
          }}
          onKeyDown={(e) => {
            // The palette's own keys stay out of the form.
            e.stopPropagation();
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && name.trim()) make.mutate();
          }}
        >
          <textarea
            autoFocus
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            rows={3}
            placeholder="Where it's heading, in a sentence or two."
            className="w-full rounded border border-stone-300 p-2 text-detail"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="A short name"
            className="w-full rounded border border-stone-300 px-2 py-1 text-detail"
          />
          <label className="flex items-center gap-2 text-label text-ink-soft">
            <input type="checkbox" checked={session} onChange={(e) => setSession(e.target.checked)} />
            make it the focus: the session, from now
          </label>
          {make.error && <p className="text-label text-rose-700">{make.error.message}</p>}
          <div className="flex gap-2">
            <button type="submit" className={primary} disabled={make.isPending || !name.trim()}>Make it</button>
            <button type="button" className={button} onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
    </span>
  );
}
