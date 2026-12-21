// Enhance (moquette): the code in its file, at a commit, in an overlay you visit. Past the
// line the pair drew ("the line between home and exploring is the code itself"): what's
// here is the app's own reading of git, nobody's claim. What leaves is plain references,
// through a cart that lives only in memory until it becomes a lens or is copied.

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import { pageQuery, postJson, useSettings } from "./api.ts";
import { HyperLink, sitePath, usePageContext } from "./links.tsx";
import { SafeHtml } from "./SafeHtml.tsx";
import { useKeys } from "./keys.tsx";
import { useLensList } from "../renderers/lenses.tsx";
import { Icon } from "./Icon.tsx";
import { isViewFile, ViewHistory } from "./viewHistory.tsx";

export interface ZoomTarget {
  file: string;
  commit: string;
  start?: number;
  end?: number;
  /** The entry it was opened from, as its address on the site: `plans/x/#id`. */
  entry?: string;
}

/** The entry a code view belongs to, when the page drawing it isn't that entry's own (a tour). */
export const ZoomFrom = createContext<string | undefined>(undefined);

function readZoom(search: string): ZoomTarget | undefined {
  const q = new URLSearchParams(search);
  const file = q.get("zf"), commit = q.get("zc");
  if (!file || !commit) return undefined;
  const [start, end] = (q.get("zl") ?? "").split("-").map(Number);
  return { file, commit, start: start || undefined, end: end || start || undefined, entry: q.get("ze") ?? undefined };
}

export function withZoom(search: string, t: ZoomTarget | undefined): string {
  const q = new URLSearchParams(search);
  for (const k of ["zf", "zc", "zl", "ze"]) q.delete(k);
  if (t) {
    q.set("zf", t.file);
    q.set("zc", t.commit);
    if (t.start) q.set("zl", t.end && t.end !== t.start ? `${t.start}-${t.end}` : `${t.start}`);
    if (t.entry) q.set("ze", t.entry);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

function useZoomNav() {
  const router = useRouter();
  const location = useLocation();
  return (t: ZoomTarget | undefined, replace = false) =>
    router.navigate({ href: `${location.pathname}${withZoom(location.searchStr, t)}${location.hash ? `#${location.hash}` : ""}`, replace });
}

/** A view's history in enhance (linsey): `z` on a view, its takes from the one it is now. */
export function HistoryButton({ file, taken }: { file: string; taken: string }) {
  const ctx = usePageContext();
  const open = useZoomNav();
  if (!ctx.local) return null;
  return (
    <button
      type="button"
      className="rounded border border-stone-300 bg-white px-1.5 py-0 text-xs text-stone-600 hover:bg-stone-100"
      onClick={() => open({ file, commit: taken })}
      data-key-action="zoom"
      title="The view's takes, one after another (z)"
    >
      <Icon name="enhance" className="mr-1" />its takes
    </button>
  );
}

/** "enhance" on a code view: the overlay here; for another project's site, its forge. */
export function EnhanceButton({ target }: { target: ZoomTarget }) {
  const ctx = usePageContext();
  const open = useZoomNav();
  const button = "rounded border border-stone-300 bg-white px-1.5 py-0 text-xs text-stone-600 hover:bg-stone-100";
  if (ctx.local) {
    return (
      <button type="button" className={button} onClick={() => open(target)} data-key-action="zoom" title="The code in its file (z)">
        <Icon name="enhance" className="mr-1" />enhance
      </button>
    );
  }
  if (!ctx.repository) return null;
  const lines = target.start ? `#L${target.start}${target.end && target.end !== target.start ? `-L${target.end}` : ""}` : "";
  return (
    <a href={`${ctx.repository}/blob/${target.commit}/${target.file}${lines}`} target="_blank" rel="noreferrer" className={button}>
      <Icon name="enhance" className="mr-1" />enhance <Icon name="external" />
    </a>
  );
}

// the cart: in memory only, until it's a lens or copied

export type CartItem =
  | { kind: "entry"; reference: string; plan: string; entryKind: string; title: string }
  | { kind: "code"; file: string; commit: string; start: number; end: number };

let cart: CartItem[] = [];
const listeners = new Set<() => void>();
const setCart = (next: CartItem[]) => {
  cart = next;
  listeners.forEach((l) => l());
};
function useCart(): CartItem[] {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => cart);
}
const take = (item: CartItem) => {
  const same = (a: CartItem) => JSON.stringify(a) === JSON.stringify(item);
  if (!cart.some(same)) setCart([...cart, item]);
};

const codeLine = (c: Extract<CartItem, { kind: "code" }>) =>
  `\`${c.file}\` @${c.commit.slice(0, 7)}, ${c.start === c.end ? `line ${c.start}` : `lines ${c.start}–${c.end}`}`;

const span = (ref: string) => ref.includes("`") ? `\`\` ${ref} \`\`` : `\`${ref}\``;


/** An entry on a file's page, as a reference with its title as written (flannel's rule). */
async function referenceOf(e: Item, url: string): Promise<string> {
  const r = await postJson("/api/reference", {
    kind: "planName",
    name: text(e, "plan"),
    asBuilt: /\/as-built\//.test(url),
    entry: { kind: text(e, "kind"), title: text(e, "title") },
  });
  return r.reference as string;
}

// the overlay

/** The lines phoropter gives a view: where its quote matched, or where a trace says it went. */
function linesOf(view: Item): { file?: string; start?: number; end?: number } {
  const m = items(view, "match")[0];
  if (m) return { start: Number(text(m, "startLine")), end: Number(text(m, "endLine")) };
  const t = items(view, "trace")[0];
  if (t) return { file: text(t, "file"), start: Number(text(t, "startLine")), end: Number(text(t, "endLine")) };
  return {};
}

export function targetOf(view: Item, entry?: string): ZoomTarget | undefined {
  const commit = all(view, "commit")[0];
  const sha = commit?.kind === "value" ? commit.value : undefined;
  const l = linesOf(view);
  const file = l.file ?? text(view, "file");
  return file && sha ? { file, commit: sha, start: l.start, end: l.end, entry } : undefined;
}

/** The file's timeline (bourette): every commit phoropter viewed its entries at, oldest first,
 * each saying whose work began or landed there, dated, the marked entry's stops ringed. */
function Timeline({ t, standing, marked, touching }: {
  t: ZoomTarget;
  standing: Standing[];
  marked?: string;
  touching?: Set<string>;
}) {
  const open = useZoomNav();
  type Event = { key: string; role: string; title: string; plan: string };
  const at = new Map<string, Event[]>();
  for (const s of standing) {
    for (const v of s.views) {
      if (!v.sha) continue;
      at.set(v.sha, [...(at.get(v.sha) ?? []), { key: s.key, role: v.role, title: text(s.item, "title") ?? "", plan: text(s.item, "plan") ?? "" }]);
    }
  }
  if (!at.has(t.commit)) at.set(t.commit, []);
  const shas = [...at.keys()].sort();
  const info = useQuery({
    queryKey: ["commits", shas],
    queryFn: async () => (await postJson("/api/commits", { shas })).commits as { sha: string; date: string; subject: string }[],
    enabled: shas.length > 0,
  });
  const meta = new Map((info.data ?? []).map((c) => [c.sha, c]));
  const ordered = shas.slice().sort((a, b) => (meta.get(a)?.date ?? "").localeCompare(meta.get(b)?.date ?? ""));
  const markedStops = new Set(standing.find((s) => s.key === marked)?.views.map((v) => v.sha) ?? []);
  const fmt = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const roleWord: Record<string, string> = { base: "began", "as-built head": "landed", generated: "now" };
  return (
    <div className="flex items-stretch gap-1 overflow-x-auto border-b border-stone-800 px-4 py-1.5 text-xs">
      <span className="self-center pr-1 text-stone-400">timeline</span>
      {ordered.map((sha) => {
        const events = at.get(sha) ?? [];
        const c = meta.get(sha);
        const on = sha === t.commit;
        const isMarked = markedStops.has(sha);
        // The stops where an entry on the selected lines began or landed (ninon).
        const touches = !!touching && events.some((e) => touching.has(e.key) && e.role !== "generated");
        const began = events.filter((e) => e.role === "base").length;
        const landed = events.filter((e) => e.role === "as-built head").length;
        const isNow = events.some((e) => e.role === "generated");
        const lines = standing.find((s) => s.key === marked)?.views.find((v) => v.sha === sha)?.start;
        const title = [
          `${sha.slice(0, 7)} · ${c ? new Date(c.date).toLocaleString() : ""}`,
          c?.subject ?? "",
          ...events.filter((e) => e.role !== "generated").map((e) => `${roleWord[e.role] ?? e.role}: ${e.plan} › ${e.title}`),
        ].filter(Boolean).join("\n");
        return (
          <button
            key={sha}
            type="button"
            title={title}
            onClick={() => open({ file: t.file, commit: sha, start: lines, end: undefined, entry: t.entry }, true)}
            className={`shrink-0 rounded px-2 py-0.5 text-left ${on ? "bg-sky-700 text-white" : "bg-stone-800 text-stone-300 hover:bg-stone-700"} ${
              isMarked ? "ring-2 ring-amber-400" : ""
            }`}
          >
            <span className="block font-mono">
              {touches && <span className="mr-1 inline-block size-2 rounded-full bg-sky-400" title="An entry on the selected lines began or landed here" />}
              {isNow ? "now" : fmt(c?.date)}
            </span>
            <span className="block text-[10px] opacity-70">
              {sha.slice(0, 7)}
              {began > 0 && ` · ${began} began`}
              {landed > 0 && ` · ${landed} landed`}
            </span>
          </button>
        );
      })}
      {markedStops.size > 0 && (
        <span className="self-center whitespace-nowrap pl-2 text-[11px] text-stone-400">
          <span className="mr-1 inline-block size-2 rounded-sm ring-2 ring-amber-400" />
          {text(standing.find((s) => s.key === marked)!.item, "title")}
        </span>
      )}
    </div>
  );
}

// the margin speaks (charmeuse): each entry's lines in the code, its reason beside them

const kindColor: Record<string, { bar: string; band: string; text: string }> = {
  Decision: { bar: "bg-sky-400", band: "bg-sky-400/15", text: "text-sky-300" },
  Decline: { bar: "bg-rose-400", band: "bg-rose-400/15", text: "text-rose-300" },
  Guess: { bar: "bg-amber-400", band: "bg-amber-400/20", text: "text-amber-300" },
  Chose: { bar: "bg-teal-400", band: "bg-teal-400/15", text: "text-teal-300" },
  Changed: { bar: "bg-violet-400", band: "bg-violet-400/15", text: "text-violet-300" },
  Answered: { bar: "bg-emerald-400", band: "bg-emerald-400/15", text: "text-emerald-300" },
};
const colorOf = (kind?: string) => kindColor[kind ?? ""] ?? { bar: "bg-stone-400", band: "bg-stone-400/15", text: "text-stone-300" };

interface Standing {
  key: string;
  /** The entry as the file's page lists it. */
  item: Item;
  /** Its address on the site, `plans/x/#id`. */
  url: string;
  kind?: string;
  /** The entry as its plan's page has it, with its anchors and reason, once read. */
  entry?: Item;
  /** The commits phoropter viewed it at in this file, with each one's role and lines there. */
  views: { role: string; sha: string; start?: number }[];
  /** Where it stands in this file at this commit: lines, the whole file, gone, or unknown here. */
  here: { lines: [number, number] } | { whole: true } | { made: true } | { gone: string } | { knownAt?: string } | undefined;
}

/** Every entry on the file, read from its plan's page, placed at this commit (charmeuse). */
function useStanding(t: ZoomTarget): Standing[] {
  const ctx = usePageContext();
  const filePage = useQuery(pageQuery(ctx.site, `files/${t.file}/`));
  const listed = filePage.data?.page.main ? items(filePage.data.page.main, "anchoredBy") : [];
  const urlOf = (e: Item) => {
    const u = all(e, "url")[0];
    return u?.kind === "value" ? sitePath(ctx, u.value) : "";
  };
  const when = (e: Item) => e.element.querySelector("time:not([itemprop])")?.getAttribute("datetime") ?? "";
  const ordered = listed.slice().sort((a, b) => when(a).localeCompare(when(b)));
  const paths = [...new Set(ordered.map((e) => urlOf(e).split("#")[0]))];
  const pages = useQueries({ queries: paths.map((p) => pageQuery(ctx.site, p)) });
  return ordered.map((item) => {
    const url = urlOf(item);
    const [path, id] = url.split("#");
    const page = pages[paths.indexOf(path)]?.data?.page.main;
    const entry = page ? items(page, "entry").find((e) => e.element.id === id) : undefined;
    let here: Standing["here"];
    let seen: Standing["views"] = [];
    if (entry) {
      const anchor = items(entry, "anchor").find((a) =>
        text(a, "where")?.split(" ")[0] === t.file ||
        items(a, "view").some((v) => text(v, "file") === t.file || linesOf(v).file === t.file)
      );
      const views = anchor ? items(anchor, "view") : [];
      const isNew = anchor && text(anchor, "new") === "true";
      const sha = (v: Item) => {
        const c = all(v, "commit")[0];
        return c?.kind === "value" ? c.value : "";
      };
      seen = views.map((x) => ({ role: text(x, "role") ?? "", sha: sha(x), start: linesOf(x).start }));
      const v = views.find((x) => sha(x) === t.commit);
      const trace = v && items(v, "trace")[0];
      if (isNew && !views.length) here = { made: true };
      else if (!v) here = { knownAt: views.find((x) => text(x, "role") === "generated") ? "now" : undefined };
      else if (trace && text(trace, "how") === "removed") here = { gone: `removed${text(trace, "removedIn") ? ` in ${text(trace, "removedIn")!.slice(0, 7)}` : ""}` };
      else {
        const l = linesOf(v);
        const status = text(v, "status") ?? "";
        if (l.start && (!l.file || l.file === t.file)) here = { lines: [l.start, Math.max(l.start, l.end ?? l.start)] };
        else if (status === "no-quote" || status === "found") here = { whole: true };
        else here = { gone: status };
      }
    }
    return { key: url, item, url, kind: text(item, "kind"), entry, views: seen, here };
  });
}

function Card({ s, pinned, active, onActive, touched }: {
  s: Standing;
  pinned: boolean;
  active: boolean;
  onActive: (key: string | undefined, scroll?: boolean) => void;
  /** With lines selected: whether this entry's lines touch them; undefined with none selected. */
  touched?: boolean;
}) {
  const [open, setOpen] = useState(pinned);
  const [error, setError] = useState<string | undefined>();
  const reason = s.entry ? all(s.entry, "reason")[0] : undefined;
  const c = colorOf(s.kind);
  const here = s.here;
  const where = !here
    ? "reading…"
    : "lines" in here
    ? here.lines[0] === here.lines[1] ? `line ${here.lines[0]}` : `lines ${here.lines[0]}–${here.lines[1]}`
    : "whole" in here
    ? "the whole file"
    : "made" in here
    ? "new: its anchor said the work would make this file"
    : "gone" in here
    ? `gone: ${here.gone}`
    : here.knownAt
    ? `lines known at ${here.knownAt}`
    : "no lines at this commit";
  return (
    <li
      data-card={s.key}
      className={`rounded border-l-4 p-1.5 transition-opacity ${c.bar.replace("bg-", "border-")} ${
        active ? "bg-stone-700/70" : pinned ? "bg-sky-900/40" : ""
      } ${touched === true ? "ring-2 ring-sky-400" : touched === false ? "opacity-35" : ""}`}
      onMouseEnter={() => onActive(s.key)}
      onMouseLeave={() => onActive(undefined)}
    >
      <div className="text-[11px] uppercase tracking-wide text-stone-400">
        <span className={c.text}>{s.kind}</span> · {text(s.item, "plan")}{pinned && " · you came in by"}
      </div>
      <button type="button" className="text-left text-sm text-stone-100 hover:underline" onClick={() => onActive(s.key, true)}>
        {text(s.item, "title")}
      </button>
      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-400">
        <span>{where}</span>
        {reason && (
          <button type="button" className="text-sky-300 hover:underline" onClick={() => setOpen(!open)}>{open ? "hide why" : "why"}</button>
        )}
        <HyperLink href={all(s.item, "url")[0]?.kind === "value" ? (all(s.item, "url")[0] as { value: string }).value : ""} className="hover:text-white">
          its plan <Icon name="external" />
        </HyperLink>
        <button
          type="button"
          className="rounded bg-stone-700 px-1.5 text-stone-200 hover:bg-stone-600"
          onClick={() =>
            referenceOf(s.item, s.url).then(
              (reference) =>
                take({ kind: "entry", reference, plan: reference.split(" › ")[0], entryKind: s.kind ?? "", title: text(s.item, "title") ?? "" }),
              (x) => setError(x.message),
            )}
        >
          take
        </button>
      </div>
      {open && reason && <SafeHtml element={reason.element} className="mt-1 text-xs leading-5 text-stone-300" />}
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </li>
  );
}

function Margin({ t, standing, active, onActive, sel, touching }: {
  t: ZoomTarget;
  standing: Standing[];
  active?: string;
  onActive: (key: string | undefined, scroll?: boolean) => void;
  sel?: { a: number; b: number };
  touching?: Set<string>;
}) {
  const pinned = standing.find((s) => s.url === t.entry);
  const rest = standing.filter((s) => s !== pinned);
  const banded = standing.filter((s) => s.here && "lines" in s.here).length;
  const list = useRef<HTMLElement>(null);
  // With lines selected, the margin goes to the first card they light, unless one shows (cendal).
  const touchKey = touching ? [...touching].join("|") : "";
  useEffect(() => {
    const box = list.current;
    if (!box || !touching?.size) return;
    const cards = [...box.querySelectorAll<HTMLElement>("[data-card]")].filter((c) => touching.has(c.dataset.card ?? ""));
    const r = box.getBoundingClientRect();
    const shown = cards.some((c) => {
      const cr = c.getBoundingClientRect();
      return cr.bottom > r.top && cr.top < r.bottom;
    });
    if (!shown) cards[0]?.scrollIntoView({ block: "nearest" });
  }, [touchKey]);
  return (
    <aside ref={list} className="h-full space-y-2 overflow-y-auto p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
        Standing on this file ({standing.length}), {banded} at lines here
      </p>
      {sel && touching && (
        <p className="rounded bg-sky-900/50 px-2 py-1 text-xs text-sky-100">
          {Math.min(sel.a, sel.b) === Math.max(sel.a, sel.b) ? `Line ${sel.a}` : `Lines ${Math.min(sel.a, sel.b)}–${Math.max(sel.a, sel.b)}`}:{" "}
          {touching.size === 0
            ? "no entry stands on them here."
            : `${touching.size} ${touching.size === 1 ? "entry stands" : "entries stand"} on them.`}
        </p>
      )}
      <ul className="space-y-1.5">
        {pinned && <Card s={pinned} pinned active={active === pinned.key} onActive={onActive} touched={touching && touching.has(pinned.key)} />}
        {rest.map((s) => (
          <Card key={s.key} s={s} pinned={false} active={active === s.key} onActive={onActive} touched={touching && touching.has(s.key)} />
        ))}
      </ul>
      <p className="text-[11px] text-stone-500">In the order they landed. Unmarked lines aren't lesser: no entry covers them.</p>
    </aside>
  );
}

type Sel = { a: number; b: number } | undefined;

function FileText({ t, standing, active, onActive, scrollTo, sel, setSel }: {
  t: ZoomTarget;
  standing: Standing[];
  active?: string;
  onActive: (key: string | undefined, scroll?: boolean) => void;
  scrollTo?: number;
  sel: Sel;
  setSel: (s: Sel) => void;
}) {
  const code = useQuery({
    queryKey: ["code", t.file, t.commit],
    queryFn: () => postJson("/api/code", { path: t.file, commit: t.commit }) as Promise<{ text: string }>,
  });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const n = scrollTo ?? t.start;
    if (n) box.current?.querySelector(`[data-line="${n}"]`)?.scrollIntoView({ block: "center" });
  }, [code.data, t.start, scrollTo]);
  if (code.error) {
    const m = (code.error as Error).message;
    return (
      <p className="p-4 text-sm text-stone-300">
        {/exists on disk, but not in|does not exist in/.test(m)
          ? `${t.file} isn't there at ${t.commit.slice(0, 7)}: the work that made it hadn't landed yet.`
          : m}
      </p>
    );
  }
  if (!code.data) return <p className="p-4 text-sm text-stone-400">Reading {t.file} at {t.commit.slice(0, 7)}…</p>;
  const lines = code.data.text.replace(/\n$/, "").split("\n");
  const lo = sel ? Math.min(sel.a, sel.b) : 0, hi = sel ? Math.max(sel.a, sel.b) : 0;
  const bands = standing.flatMap((s) => s.here && "lines" in s.here ? [{ key: s.key, kind: s.kind, a: s.here.lines[0], b: s.here.lines[1] }] : []);
  const activeBand = bands.find((b) => b.key === active);
  return (
    <div ref={box} className="relative">
      {sel && (
        <div className="sticky top-0 z-10 flex items-center gap-2 bg-stone-800 px-3 py-1 text-xs text-stone-200">
          lines {lo}–{hi}
          <button
            type="button"
            className="rounded bg-sky-700 px-2 py-0.5 text-white hover:bg-sky-600"
            onClick={() => {
              take({ kind: "code", file: t.file, commit: t.commit, start: lo, end: hi });
              setSel(undefined);
            }}
          >
            take these lines
          </button>
          <button type="button" className="text-stone-400 hover:text-white" onClick={() => setSel(undefined)}>clear</button>
        </div>
      )}
      <pre className="code-view py-2 text-xs leading-5">
        {lines.map((line, i) => {
          const n = i + 1;
          const isMarked = !!t.start && n >= t.start && n <= (t.end ?? t.start);
          const isSel = sel && n >= lo && n <= hi;
          const on = bands.filter((b) => n >= b.a && n <= b.b);
          const inActive = activeBand && n >= activeBand.a && n <= activeBand.b;
          return (
            <div
              key={n}
              data-line={n}
              className={`flex ${isSel ? "bg-sky-500/30" : inActive ? colorOf(activeBand.kind).band : isMarked ? "bg-amber-500/25" : ""}`}
            >
              <span className="flex w-6 shrink-0 justify-end gap-px pr-1">
                {on.slice(0, 4).map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    title={standing.find((s) => s.key === b.key)?.item && text(standing.find((s) => s.key === b.key)!.item, "title")}
                    className={`w-1 ${colorOf(b.kind).bar} ${active && active !== b.key ? "opacity-40" : ""}`}
                    onClick={() => onActive(b.key, false)}
                    onMouseEnter={() => onActive(b.key)}
                  />
                ))}
              </span>
              <span
                className="line-number inline-block w-12 shrink-0 cursor-pointer select-none pr-3 text-right hover:text-white"
                title="Click to start a selection; shift-click to end it"
                onClick={(e) => setSel(e.shiftKey && sel ? { a: sel.a, b: n } : { a: n, b: n })}
              >
                {n}
              </span>
              <span className="whitespace-pre">{line}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}

/**
 * The whole file at a glance (cendal): a strip the pane's height, a tick wherever an entry's
 * lines are, colored by kind, a box for what's on screen. No code drawn: not an editor's
 * minimap. The gaps are lines no entry stands on, and nothing marks them.
 */
function Overview({ t, standing, active, touching, sel, view, onJump }: {
  t: ZoomTarget;
  standing: Standing[];
  active?: string;
  touching?: Set<string>;
  sel?: { a: number; b: number };
  view: { top: number; height: number };
  onJump: (line: number) => void;
}) {
  const code = useQuery({
    queryKey: ["code", t.file, t.commit],
    queryFn: () => postJson("/api/code", { path: t.file, commit: t.commit }) as Promise<{ text: string }>,
  });
  const total = code.data ? code.data.text.replace(/\n$/, "").split("\n").length : 0;
  const strip = useRef<HTMLDivElement>(null);
  if (!total) return <div />;
  const pct = (line: number) => `${((line - 1) / total) * 100}%`;
  const span = (a: number, b: number) => `max(${((b - a + 1) / total) * 100}%, 3px)`;
  const lit = (key: string) => (touching ? touching.has(key) : active ? active === key : true);
  return (
    <div
      ref={strip}
      className="relative h-full cursor-pointer border-l border-stone-700 bg-stone-950/60"
      title="The whole file: where its entries stand. Click to go there."
      onClick={(e) => {
        const r = strip.current!.getBoundingClientRect();
        onJump(Math.max(1, Math.round(((e.clientY - r.top) / r.height) * total)));
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-0 rounded-sm border border-stone-400/40 bg-stone-100/10"
        style={{ top: `${view.top * 100}%`, height: `${Math.max(view.height * 100, 1)}%` }}
      />
      {sel && (
        <div
          className="pointer-events-none absolute inset-x-0 bg-sky-400/40"
          style={{ top: pct(Math.min(sel.a, sel.b)), height: span(Math.min(sel.a, sel.b), Math.max(sel.a, sel.b)) }}
        />
      )}
      {standing.flatMap((s) =>
        s.here && "lines" in s.here
          ? [
            <div
              key={s.key}
              className={`pointer-events-none absolute left-1 right-1 rounded-sm ${colorOf(s.kind).bar} ${lit(s.key) ? "" : "opacity-25"}`}
              style={{ top: pct(s.here.lines[0]), height: span(s.here.lines[0], s.here.lines[1]) }}
            />,
          ]
          : []
      )}
    </div>
  );
}

/** The overlay's inside: the file and its margin share who's standing where, and which one is lit. */
function Inside({ t }: { t: ZoomTarget }) {
  const standing = useStanding(t);
  // Hovering previews; choosing (a card's title, a gutter mark) sticks until another is chosen.
  const [hovered, setHovered] = useState<string | undefined>();
  const [chosen, setChosen] = useState<string | undefined>();
  const active = hovered ?? chosen;
  const [scrollTo, setScrollTo] = useState<number | undefined>();
  // Lines selected (to take, or to ask who stands on them) and the entries they touch (ninon).
  const [sel, setSel] = useState<{ a: number; b: number } | undefined>();
  const touching = sel
    ? new Set(standing.filter((s) => {
      if (!s.here) return false;
      if ("whole" in s.here) return true;
      if (!("lines" in s.here)) return false;
      const lo = Math.min(sel.a, sel.b), hi = Math.max(sel.a, sel.b);
      return s.here.lines[0] <= hi && s.here.lines[1] >= lo;
    }).map((s) => s.key))
    : undefined;
  const onActive = (key: string | undefined, scroll?: boolean) => {
    if (scroll === undefined) setHovered(key);
    else {
      setChosen(key);
      setHovered(undefined);
    }
    const s = standing.find((x) => x.key === key);
    if (scroll === true && s?.here && "lines" in s.here) setScrollTo(s.here.lines[0]);
    if (scroll === false && key) document.querySelector(`[data-card="${CSS.escape(key)}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const pane = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, height: 1 });
  const measure = () => {
    const el = pane.current;
    if (el && el.scrollHeight) setView({ top: el.scrollTop / el.scrollHeight, height: el.clientHeight / el.scrollHeight });
  };
  useEffect(() => {
    measure();
    const el = pane.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const jump = (line: number) => {
    pane.current?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: "center" });
  };
  return (
    <>
    <Timeline t={t} standing={standing} marked={chosen ?? t.entry} touching={touching} />
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_0.875rem_22rem]">
      <div ref={pane} className="min-h-0 overflow-auto" onScroll={measure}>
        <FileText t={t} standing={standing} active={active} onActive={onActive} scrollTo={scrollTo} sel={sel} setSel={setSel} />
      </div>
      <Overview t={t} standing={standing} active={active} touching={touching} sel={sel} view={view} onJump={jump} />
      <div className="min-h-0 border-l border-stone-700">
        <Margin t={t} standing={standing} active={active} onActive={onActive} sel={sel} touching={touching} />
      </div>
    </div>
    </>
  );
}

function Cart({ onLeave }: { onLeave: () => void }) {
  const items_ = useCart();
  const ctx = usePageContext();
  const keys = useKeys();
  const client = useQueryClient();
  const { data: settings } = useSettings();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<string | undefined>();
  // Any of the lenses, the open one or the last one used first, as "+ lens" offers them (chiffon).
  const lenses = useLensList().data?.lenses ?? [];
  const [picked, setPicked] = useState<string | undefined>();
  const chosen = picked ?? keys.openLens ?? settings?.lastLens ?? lenses[0]?.file ?? "";
  if (!items_.length) {
    return (
      <p className="text-xs text-stone-400">
        {status ? <span className="mr-2 text-emerald-300">{status}</span> : null}
        Nothing taken. "take" an entry, or click line numbers to take lines.
      </p>
    );
  }
  const author = settings?.author ?? "someone";
  const date = new Date().toLocaleDateString("en-CA");
  const codeProse = items_.filter((i) => i.kind === "code").map((c) => `Code (${author}, ${date}): ${codeLine(c as Extract<CartItem, { kind: "code" }>)}`);
  const into = async (file: string) => {
    for (const i of items_) {
      if (i.kind !== "entry") continue;
      await postJson("/api/lenses", { action: "append", lens: { file }, plan: i.plan, entry: { kind: i.entryKind, title: i.title } });
    }
    if (codeProse.length) {
      const r = await postJson("/api/lenses", { action: "read", file });
      await postJson("/api/lenses", { action: "save", file, sha256: r.sha256, text: `${r.text.replace(/\n+$/, "")}\n\n${codeProse.join("\n\n")}\n` });
    }
    client.invalidateQueries({ queryKey: ["page", ctx.site] });
    setCart([]);
    setStatus(`Into ${file}.`);
  };
  const copy = async () => {
    const said = items_.map((i) => i.kind === "entry" ? `- ${span(i.reference)}` : `- ${codeLine(i)}`).join("\n");
    await navigator.clipboard.writeText(`From exploring the code:\n${said}`).catch(() => {});
    setStatus("Copied for Claude.");
  };
  return (
    <div className="space-y-2">
      <ul className="space-y-0.5 text-xs text-stone-200">
        {items_.map((i, n) => (
          <li key={n} className="flex items-baseline gap-2">
            <span className="text-stone-500">{i.kind === "entry" ? "entry" : "code"}</span>
            <code className="flex-1 truncate">{i.kind === "entry" ? i.reference : codeLine(i)}</code>
            <button type="button" className="text-stone-500 hover:text-white" onClick={() => setCart(items_.filter((_, m) => m !== n))}><Icon name="close" /></button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="a new lens's name"
          className="rounded border border-stone-600 bg-stone-800 px-1.5 py-0.5 text-stone-100"
        />
        <button
          type="button"
          disabled={!name.trim()}
          className="rounded bg-sky-700 px-2 py-0.5 text-white hover:bg-sky-600 disabled:opacity-40"
          onClick={async () => {
            try {
              const created = await postJson("/api/lenses", { action: "create", name, intro: "Taken while exploring the code." });
              await into(created.file);
            } catch (e) {
              setStatus((e as Error).message);
            }
          }}
        >
          make a lens
        </button>
        {lenses.length > 0 && (
          <span className="flex items-center gap-1">
            <select
              value={chosen}
              onChange={(e) => setPicked(e.target.value)}
              className="max-w-[16rem] rounded border border-stone-600 bg-stone-800 px-1 py-0.5 text-stone-100"
            >
              {lenses.map((l) => <option key={l.file} value={l.file}>{l.title}</option>)}
            </select>
            <button
              type="button"
              className="rounded bg-stone-700 px-2 py-0.5 text-stone-100 hover:bg-stone-600"
              onClick={() => into(chosen).catch((e) => setStatus(e.message))}
            >
              add to this lens
            </button>
          </span>
        )}
        <button type="button" className="rounded bg-stone-700 px-2 py-0.5 text-stone-100 hover:bg-stone-600" onClick={copy}>
          <Icon name="copy" className="mr-1" />copy for Claude
        </button>
        <button type="button" className="text-stone-400 hover:text-white" onClick={() => setCart([])}>empty</button>
        <button type="button" className="text-stone-400 hover:text-white" onClick={onLeave}>leave</button>
      </div>
      {status && <p className="text-xs text-emerald-300">{status}</p>}
    </div>
  );
}

/** The overlay, when the address says to show one. Esc or "leave" closes it. */
export function Zoom() {
  const location = useLocation();
  const t = readZoom(location.searchStr);
  const nav = useZoomNav();
  const leave = () => nav(undefined);
  useEffect(() => {
    if (!t) return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key === "Escape" && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        leave();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  if (!t) return null;
  return (
    // The same sheet as every weighing, over the same ground: wide, for code, and dark inside.
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-900/45 p-6 pt-12 backdrop-blur-[2px] backdrop-grayscale-[70%]" data-zoom>
      <div className="mx-auto flex min-h-0 w-[min(110rem,100%)] flex-1 flex-col overflow-hidden rounded-lg border border-sky-300 bg-stone-900 text-stone-100 shadow-2xl">
        <header className="flex flex-wrap items-baseline gap-2 border-b border-sky-800 bg-sky-950 px-4 py-1.5 text-xs text-sky-100">
          <span className="font-semibold">weighing</span>
          <code>{t.file}</code>
          <code className="text-sky-200/70">@{t.commit.slice(0, 7)}</code>
          <span className="text-sky-200/70">{isViewFile(t.file) ? "the view's takes, as git keeps them" : "the app's reading of git, nobody's claim"}</span>
          <button type="button" className="ml-auto text-sky-200/80 hover:text-sky-50" onClick={leave}>esc back</button>
        </header>
        {isViewFile(t.file)
          ? <ViewHistory key={t.file} file={t.file} commit={t.commit} onStop={(sha) => nav({ file: t.file, commit: sha }, true)} />
          : <Inside key={t.file} t={t} />}
        {!isViewFile(t.file) && (
          <footer className="border-t border-stone-700 px-4 py-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-400">Bringing back</p>
            <Cart onLeave={leave} />
          </footer>
        )}
      </div>
    </div>
  );
}
