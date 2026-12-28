// The modes and the work (sarcenet): what the hands are doing (Normal, Insert, Weighing;
// Looking went with the look, tobine) and what for (a session, drafting, exploring; tammy folded tending and sorting into
// gathering), named on the mode line. It changes no key: it lists what each does now, by place, and marks the
// keys that share an act with another, or mean something else by the work.

import { type Command, commands, display, keyOf } from "./keymap.ts";
import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { pageQuery, sitesQuery } from "./api.ts";
import { onSay, onStale, onWhere, say, type Where } from "./status.ts";
import { ThemeToggle } from "./theme.tsx";
import { Icon } from "./Icon.tsx";
import { resolvePath } from "../lens/resolve.ts";
import { useLeaveSession } from "../renderers/session.tsx";

export type Mode = "Normal" | "Insert" | "Weighing";
export type Place = "panels" | "home" | "a page" | "the library" | "enhance" | "a text box" | "the library's filter";

export interface ModeKey {
  key: string;
  label: string;
  /** Why this one's odd: it means different things by context, or another key does the same. */
  odd?: string;
}

/** What each mode's keys do now, where it is. One table, listed by the line and which-key; the
 * rebindable ones read the key table (genappe), so a person's own keys show as theirs. */
export function modeKeys(): Record<Place, ModeKey[]> {
  const k = (c: Command) => display(keyOf(c));
  const move = { key: `${k("stop.next")} / ${k("stop.prev")} · ctrl+d / u`, label: "next / previous stop · half a screen" };
  const row = (c: Command): ModeKey => ({ key: k(c), label: commands[c].label });
  return {
  panels: [
    move,
    { key: `${k("column.left")} / ${k("column.right")}`, label: "the column to the left / right" },
    row("go"),
    row("close"),
    row("trail.start"),
    row("trail.end"),
    { key: "tab", label: "on through the stop's buttons; enter presses one" },
    { key: "", label: "in the last column, the next one previews what the cursor is on" },
    row("find"),
    row("sort"),
    row("zoom"),
    row("bring"),
    { key: "esc", label: "nothing: already Normal" },
    row("leader"),
  ],
  home: [
    { key: `${k("column.left")} / ${k("column.right")} · ← / →`, label: "the choice to the left / right" },
    { key: `${k("stop.next")} / ${k("stop.prev")} · ↓ / ↑`, label: "down into what's below, and through it; up from its top, back to the row" },
    { key: k("go"), label: "go in; on a lens or a place, open it" },
    { key: "1 2 3", label: "pick one and go in" },
    { key: "i", label: "write a new focus" },
    { key: "esc", label: "nothing: already Normal" },
    row("leader"),
  ],
  "a page": [
    move,
    { key: k("go"), label: "nothing: a page has no going in", odd: "it goes in, in panels" },
    { key: k("bring"), label: "the stop under the cursor into a lens: it asks which" },
    row("zoom"),
    { key: "esc", label: "nothing: already Normal" },
    row("leader"),
  ],
  "the library": [
    { key: "j / k", label: "next / previous row" },
    { key: "enter", label: "open it: on the end of the trail, or as a page" },
    { key: "enter", label: "a lens: make it the focus (on the focus: back to the session)" },
    { key: "enter", label: "a face (views to tend, open questions): turn to it" },
    { key: "l", label: "unfold a view's evidence, or a plan's entries" },
    { key: "o", label: "open it to the right" },
    { key: "a", label: "bring into the session, or the open lens" },
    { key: "i", label: "insert in the note being written" },
    { key: "f", label: "make it the focus" },
    { key: "y", label: "copy for agent" },
    { key: "/ · @ ? #", label: "filter: anything, views, questions, plans" },
    { key: "esc", label: "close the library" },
  ],
  enhance: [
    { key: "esc", label: "back out, to the same cursor" },
  ],
  "a text box": [
    { key: "esc", label: "leave the box, keep the text" },
    { key: "ctrl+enter", label: "save" },
    { key: "ctrl+space", label: "the leader: e library · c cancel · r refresh" },
  ],
  "the library's filter": [
    { key: "↓ · tab · esc", label: "to the list" },
    { key: "enter", label: "as in the list" },
  ],
  };
}

const typing = (el: Element | null) =>
  !!el && (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement || el instanceof HTMLSelectElement ||
    (el as HTMLElement).isContentEditable);

/** The mode, read off the screen: what's raised, held or typed in. */
export function readMode(libraryOpen: boolean): { mode: Mode; place: Place } {
  if (typing(document.activeElement)) {
    return { mode: "Insert", place: libraryOpen ? "the library's filter" : "a text box" };
  }
  if (document.querySelector("[data-zoom]")) return { mode: "Weighing", place: "enhance" };
  if (libraryOpen) return { mode: "Weighing", place: "the library" };
  return { mode: "Normal", place: document.querySelector("[data-panel]") ? "panels" : document.querySelector("[data-door]") ? "home" : "a page" };
}

/** The mode, kept current: read off the screen on keys and focus, and on a short poll for
 * what raises itself (a sheet opened by a click, enhance closing). */
export function useMode(libraryOpen: boolean) {
  const [now, setNow] = useState(() => readMode(libraryOpen));
  useEffect(() => {
    const tick = () =>
      setNow((was) => {
        const next = readMode(libraryOpen);
        return next.mode === was.mode && next.place === was.place ? was : next;
      });
    tick();
    const t = setInterval(tick, 120);
    addEventListener("keyup", tick);
    addEventListener("focusin", tick);
    return () => {
      clearInterval(t);
      removeEventListener("keyup", tick);
      removeEventListener("focusin", tick);
    };
  }, [libraryOpen]);
  return now;
}

/** The work: what the hands are doing it for. A face of the home, else the focus, else none. */
export type Work = "drafting" | "session" | "exploring";

export function useWork(focus: string | null | undefined): { work: Work; words: string } {
  const { pathname, search } = useRouterState({ select: (s) => s.location });
  const face = pathname === "/s/" ? (search as { face?: string }).face : undefined;
  // A draft up turns the home to it: the home is the draft (drugget).
  const draft = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  const up = draft.data && draft.data.status < 400 && draft.data.page.kind === "draft";
  if (face === "gathering" || face === "views" || face === "questions") return { work: "exploring", words: "gathering" };
  if (up && pathname === "/s/") return { work: "drafting", words: "drafting" };
  if (focus) return { work: "session", words: `in a session · ${focus.replace(/^.*\//, "").replace(/\.md$/, "")}` };
  return { work: "exploring", words: "exploring" };
}

/** What each kind of work adds to the keys: acts that exist only there, never a key changed. */
export const workAdds: Record<Work, string> = {
  drafting: "enter opens an entry beside it, to answer; its line for the session opens the lens",
  session: "a brings in; space e, then @ or ?, to gather",
  exploring: "gathering: enter goes deeper from a category; nothing to bring into yet",
};

/** Normal is plain and every other mode is solid: the one thing on the line that stands out
 * is that bare keys don't do what they do in Normal. Which mode it is, the letter and word say. */
const pill = (mode: Mode) =>
  mode === "Normal" ? "text-ground-ink" : "bg-ground-ink text-ground-soft";

export function KeyList({ keys }: { keys: ModeKey[] }) {
  return (
    <ul className="space-y-0.5 text-label">
      {keys.map((k, i) => (
        <li key={i} className={k.odd ? "text-amber-700" : "text-ink-faint"}>
          <kbd className="font-mono text-ink-soft">{k.key}</kbd> {k.label}
          {k.odd && <span className="italic"> · {k.odd}</span>}
        </li>
      ))}
    </ul>
  );
}

/** The status line (tarpaulin): all the way across the bottom, as vim's. On the left the mode
 * and the place, and the work, whose words are the faces you can turn to; in the middle a passing
 * message; on the right the theme and the gear. A click on the mode says what its keys do. */
export function StatusLine({ libraryOpen, focus }: { libraryOpen: boolean; focus: string | null | undefined }) {
  const { mode, place } = useMode(libraryOpen);
  const [open, setOpen] = useState(false);
  const { work, words } = useWork(focus);
  const message = useMessage();
  const where = useWhere();
  const stale = useStale();
  const sites = useQuery(sitesQuery);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const repo = sites.data?.sites.find((x) => x.local)?.title ?? "phoropter";
  const path = decodeURI(pathname.replace(/^\/s\/?/, "")).replace(/\/$/, "");
  // The browser tab says which repository first, then where you are (tarpaulin).
  useEffect(() => {
    document.title = `${repo} · ${path || words}`;
  }, [repo, path, words]);
  return (
    <div className="fixed inset-x-0 bottom-0 z-[60]" data-mode={mode}>
      {open && (
        <div className="absolute bottom-full left-2 mb-1.5 w-96 rounded-lg border border-stone-300 bg-white p-3 shadow-xl">
          <p className="mb-1.5 text-label font-semibold uppercase tracking-wide text-ink-faint">
            {mode}, in {place}
          </p>
          <KeyList keys={modeKeys()[place]} />
          <p className="mt-2 border-t border-stone-200 pt-2 text-label text-ink-faint">
            <span className="font-semibold">{words}</span>: {workAdds[work]}
          </p>
        </div>
      )}
      <div className="flex items-center gap-3 border-t border-ground-line bg-ground-soft px-2 py-1 text-label text-ground-ink-soft">
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2"
          title="What this mode's keys do, and what the work adds"
        >
          <span className={`rounded-full px-2 py-px font-semibold uppercase tracking-wide ${pill(mode)}`}><span className="mr-1.5 inline-block rounded border border-current px-1 leading-tight">{mode[0]}</span>{mode}</span>
          <span>{place}</span>
        </button>
        <span aria-hidden>·</span>
        <Faces work={work} words={words} focus={focus} />
        <span className="min-w-0 flex-1 truncate text-center font-medium text-ground-ink" role="status">{stale ? <Stale /> : message ?? (where && <WhereNow where={where} />)}</span>
        <ThemeToggle />
        <Gear />
      </div>
    </div>
  );
}

/** Whether the server has refused this page's token as from before it restarted (rateen). */
function useStale(): boolean {
  const [stale, setStale] = useState(false);
  useEffect(() => onStale(setStale), []);
  return stale;
}

/** Until the page reloads, every call is refused: it says why, with the way out. */
function Stale() {
  return (
    <span>
      The server restarted since this page loaded ·{" "}
      <button type="button" className="underline hover:text-ink" onClick={() => location.reload()}>reload</button>
    </span>
  );
}

/** The latest passing message, while it lasts. */
function useMessage(): string | undefined {
  const [text, setText] = useState<string | undefined>();
  useEffect(() => onSay(setText), []);
  return text;
}

/** Where you are on the trail (wincey): the current column, the trail's copy, its record, and
 * past the second column, the way back to the start. */
function WhereNow({ where }: { where: Where }) {
  const copy = where.copy;
  return (
    <span className="font-normal">
      {where.text}
      {copy && (
        <>
          {" · "}
          <button
            type="button"
            className="hover:text-ink hover:underline"
            title="The trail to here, root first, as references an agent can resolve, and the address that reopens it"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(await copy());
                say("copied the trail");
              } catch {
                say("Couldn't reach the clipboard.");
              }
            }}
          >
            copy for agent
          </button>
        </>
      )}
      {where.home && (
        <>
          {" · "}
          <button type="button" className="hover:text-ink hover:underline" onClick={where.home} title="Back to the root and the column it opened first (0)">
            back to the start
          </button>
        </>
      )}
      {where.record && (
        <>
          {" · "}
          <a href={where.record} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline" title="This column's page as the record, as an agent reads it, in a new tab">
            record ↗
          </a>
        </>
      )}
    </span>
  );
}

function useWhere(): Where | undefined {
  const [text, setText] = useState<Where | undefined>();
  useEffect(() => onWhere(setText), []);
  return text;
}

/** The work, as a word (tammy): the faces it used to switch between are gathering's first
 * column now, so the status line has nothing to go to, only where you are. */
function Faces({ work, words, focus }: { work: Work; words: string; focus?: string | null }) {
  const leave = useLeaveSession();
  return (
    <span className={work === "exploring" ? "italic" : ""} data-work={work}>
      {words}
      {/* Leaving shows where the session is named (barege). */}
      {work === "session" && focus && (
        <>
          {" · "}
          <button type="button" className="hover:text-ground-ink hover:underline" onClick={() => void leave(focus)} title="Leave the session: the focus is dropped (space l)">
            leave
          </button>
        </>
      )}
    </span>
  );
}

/** The gear (tarpaulin): what the bar held that isn't for every minute. The icons' credits
 * (serge), the repository and the guide from the record's own links, and the record itself. */
function Gear() {
  const [open, setOpen] = useState(false);
  const [hello, setHello] = useState(false);
  const home = useQuery(pageQuery("local", ""));
  const links = home.data?.page.links ?? [];
  const repository = links.find((l) => l.rel.includes("repository"));
  const guide = links.find((l) => l.rel.includes("help"));
  const about = links.find((l) => l.rel.includes("about"));
  const item = "block rounded px-2 py-1 text-left text-ink-soft hover:bg-stone-100";
  return (
    <span className="relative">
      <button type="button" onClick={() => setOpen(!open)} title="The record, the repository, the guide, credits" className="rounded px-1.5 hover:bg-ground-strong hover:text-ground-ink">
        <Icon name="gear" className="mr-1" />more
      </button>
      {open && (
        <span className="absolute bottom-full right-0 mb-1.5 flex w-56 flex-col rounded-lg border border-stone-300 bg-white p-1.5 shadow-xl" onClick={() => setOpen(false)}>
          <button type="button" className={item} onClick={() => setHello(true)}>hello: how we work, how you work, what's due</button>
          <a className={item} href="/" target="_blank" rel="noreferrer">the record <Icon name="external" /></a>
          {about && <Link className={item} to="/s/$" params={{ _splat: resolvePath("", about.href) }}>what phoropter is</Link>}
          {guide && <Link className={item} to="/s/$" params={{ _splat: resolvePath("", guide.href) }}>the guide</Link>}
          {repository && <a className={item} href={repository.href} target="_blank" rel="noreferrer">the repository <Icon name="external" /></a>}
          <a className={item} href="/s/credits" target="_blank" rel="noreferrer">credits for the icons <Icon name="external" /></a>
          <a className={item} href="/s/licenses.txt" target="_blank" rel="noreferrer">licences: fonts, code colours <Icon name="external" /></a>
        </span>
      )}
      {hello && <Hello onClose={() => setHello(false)} />}
    </span>
  );
}

/** What `phoropter hello` prints (vicuna), from the site being served: how we work here, how you
 * work, what's come due, and where it's served. Esc or a click outside closes it. */
function Hello({ onClose }: { onClose: () => void }) {
  const text = useQuery({
    queryKey: ["hello"],
    queryFn: async () => {
      const res = await fetch("/api/hello");
      if (!res.ok) throw new Error(await res.text());
      return res.text();
    },
    staleTime: 0,
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, []);
  return (
    <span className="fixed inset-0 z-50 flex items-start justify-center bg-stone-900/45 p-6 pt-[8vh] text-left" onClick={onClose} data-hello>
      <span
        className="block max-h-[80vh] w-[min(52rem,100%)] overflow-y-auto rounded-lg border border-ground-edge bg-white p-6 text-detail text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {text.isPending && <span className="text-ink-faint">Asking phoropter…</span>}
        {text.error && <span className="text-rose-700">{text.error.message}</span>}
        {text.data && <HelloText text={text.data} />}
        <span className="mt-4 block text-label text-ink-faint">The same as <code>phoropter hello</code> at a terminal. esc closes it.</span>
      </span>
    </span>
  );
}

/** Hello's markdown, as little of it as it uses: headings, items, a quote, code and addresses. */
function HelloText({ text }: { text: string }) {
  const inline = (line: string) =>
    line.split(/(`[^`]+`|https?:\/\/\S+[^\s.,;)])/).map((part, i) =>
      part.startsWith("`")
        ? <code key={i} className="font-mono text-label">{part.slice(1, -1)}</code>
        : /^https?:/.test(part)
        ? <a key={i} href={part} className="text-sky-800 hover:underline">{part}</a>
        : part
    );
  return (
    <span className="block space-y-2">
      {text.split("\n").filter((l) => l.trim()).map((line, i) =>
        // Only hello's own first line is a title; a heading in the person's file sits under hello's.
        line.startsWith("# ") && i === 0
          ? <span key={i} className="block text-title font-semibold">{inline(line.slice(2))}</span>
          : line.startsWith("# ")
          ? <span key={i} className="block font-semibold">{inline(line.slice(2))}</span>
          : line.startsWith("## ")
          ? <span key={i} className="block pt-2 text-heading font-semibold">{inline(line.slice(3))}</span>
          : line.startsWith("- ")
          ? <span key={i} className="block pl-4 -indent-3 leading-snug">• {inline(line.slice(2))}</span>
          : line.startsWith("> ")
          ? <span key={i} className="block border-l-2 border-ground-edge pl-3 text-ink-soft">{inline(line.slice(2))}</span>
          : <span key={i} className="block whitespace-pre-wrap">{inline(line)}</span>
      )}
    </span>
  );
}
