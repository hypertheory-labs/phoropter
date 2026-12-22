// The modes and the work (sarcenet): what the hands are doing (Normal, Insert, Weighing,
// Looking) and what for (a session, tending views, sorting questions, exploring), named on
// the mode line. It changes no key: it lists what each does now, by place, and marks the
// keys that share an act with another, or mean something else by the work.

import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { pageQuery, sitesQuery } from "./api.ts";
import { onSay, onWhere, say, type Where } from "./status.ts";
import { ThemeToggle } from "./theme.tsx";
import { Icon } from "./Icon.tsx";
import { type Face, faceFrom } from "../renderers/session.tsx";
import { resolvePath } from "../lens/resolve.ts";

export type Mode = "Normal" | "Insert" | "Weighing" | "Looking";
export type Place = "panels" | "a page" | "a pinned look" | "the sheet" | "the library" | "enhance" | "a text box" | "the library's filter" | "a look";

export interface ModeKey {
  key: string;
  label: string;
  /** Why this one's odd: it means different things by context, or another key does the same. */
  odd?: string;
}

const move = { key: "j / k · ctrl+d / u", label: "next / previous stop · half a screen" };

/** What each mode's keys do now, where it is. One table, listed by the line and which-key. */
export const modeKeys: Record<Place, ModeKey[]> = {
  panels: [
    move,
    { key: "h / l", label: "the panel to the left / right" },
    { key: "enter", label: "go deeper: open it to the right; with nothing to follow, its code in enhance" },
    { key: "backspace", label: "close this column; further back, close everything right of it" },
    { key: "0", label: "back to the start: the root and the column it opened first" },
    { key: "tab", label: "on through the stop's buttons; enter presses one" },
    { key: "hold shift", label: "look at what a link names, or with none, the stop itself, wide" },
    { key: "z", label: "enhance: the stop's code in its file" },
    { key: "a", label: "bring the stop under the cursor into the session (or the open lens)" },
    { key: "esc", label: "nothing: already Normal" },
    { key: "space", label: "the leader" },
  ],
  "a page": [
    move,
    { key: "enter", label: "nothing: a page has no going in", odd: "it goes in, in panels" },
    { key: "a", label: "the stop under the cursor into a lens: it asks which" },
    { key: "z", label: "enhance: the stop's code in its file" },
    { key: "i", label: "into the box, on the home with no focus" },
    { key: "esc", label: "nothing: already Normal" },
    { key: "space", label: "the leader" },
  ],
  "the sheet": [
    move,
    { key: "esc", label: "back one step" },
    { key: "backspace", label: "back one step: it closes the top thing, as in panels" },
    { key: "a", label: "bring it in (in a session)" },
    { key: "h / l", label: "nothing while weighing" },
    { key: "hold shift", label: "look at what a link names" },
    { key: "z", label: "enhance: the stop's code in its file" },
  ],
  "the library": [
    { key: "j / k", label: "next / previous row" },
    { key: "enter", label: "open it: weighed, in a session; to the right or as a page, exploring" },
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
  "a pinned look": [
    { key: "j / k · ctrl+d / u", label: "scroll · half a screen" },
    { key: "esc", label: "put it away" },
  ],
  "a look": [
    { key: "let go of shift", label: "put it away" },
    { key: "P", label: "pin it: a page is raised in the sheet, a stop stays, weighed" },
    { key: "", label: "a stop with no link shows itself, wide" },
    { key: "shift+a", label: "bring it in" },
  ],
};

const typing = (el: Element | null) =>
  !!el && (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement || el instanceof HTMLSelectElement ||
    (el as HTMLElement).isContentEditable);

/** The mode, read off the screen: what's raised, held or typed in. */
export function readMode(libraryOpen: boolean): { mode: Mode; place: Place } {
  const sheet = !!document.querySelector("[data-sheet]");
  if (typing(document.activeElement)) {
    return { mode: "Insert", place: libraryOpen && !sheet ? "the library's filter" : "a text box" };
  }
  if (document.querySelector("[data-pinned]")) return { mode: "Weighing", place: "a pinned look" };
  if (document.querySelector("[data-look]")) return { mode: "Looking", place: "a look" };
  if (document.querySelector("[data-zoom]")) return { mode: "Weighing", place: "enhance" };
  if (sheet) return { mode: "Weighing", place: "the sheet" };
  if (libraryOpen) return { mode: "Weighing", place: "the library" };
  return { mode: "Normal", place: document.querySelector("[data-panel]") ? "panels" : "a page" };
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
export type Work = "drafting" | "session" | "tending" | "sorting" | "exploring";

export function useWork(focus: string | null | undefined): { work: Work; words: string } {
  const { pathname, search } = useRouterState({ select: (s) => s.location });
  const face = pathname === "/s/" ? (search as { face?: string }).face : undefined;
  // A draft up turns the home to it: the home is the draft (drugget).
  const draft = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  const up = draft.data && draft.data.status < 400 && draft.data.page.kind === "draft";
  if (face === "views") return { work: "tending", words: "tending views" };
  if (face === "questions") return { work: "sorting", words: "sorting questions" };
  if (up && pathname === "/s/") return { work: "drafting", words: "drafting" };
  if (focus) return { work: "session", words: `in a session · ${focus.replace(/^.*\//, "").replace(/\.md$/, "")}` };
  return { work: "exploring", words: "exploring" };
}

/** What each kind of work adds to the keys: acts that exist only there, never a key changed. */
export const workAdds: Record<Work, string> = {
  drafting: "enter opens an entry beside it, to answer; its line for the session opens the lens",
  session: "a brings in; space e, then @ or ?, to gather",
  tending: "nothing of its own yet (a retake could live here)",
  sorting: "nothing of its own yet",
  exploring: "nothing to bring into, unless a lens is open: a brings into it",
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
          <KeyList keys={modeKeys[place]} />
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
        <Faces work={work} words={words} />
        <span className="min-w-0 flex-1 truncate text-center font-medium text-ground-ink" role="status">{message ?? (where && <WhereNow where={where} />)}</span>
        <ThemeToggle />
        <Gear />
      </div>
    </div>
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

/** The work, as the faces you can turn to (tarpaulin): the one you're on in bold, the others as
 * links, and the draft when one is up. Away from the home, the work's own words, as before. */
function Faces({ work, words }: { work: Work; words: string }) {
  const location = useRouterState({ select: (s) => s.location });
  const onHome = location.pathname === "/s/";
  const draft = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  const hasDraft = !!draft.data && draft.data.status < 400 && draft.data.page.kind === "draft";
  const face = onHome ? faceFrom(location.search) : undefined;
  const faces: { face: Face; label: string }[] = [
    { face: "session", label: "session" },
    { face: "views", label: "views" },
    { face: "questions", label: "questions" },
    ...(hasDraft ? [{ face: "draft" as Face, label: "draft" }] : []),
  ];
  return (
    <span className="flex items-baseline gap-1.5" data-work={work} title={words}>
      {faces.map((f, i) => (
        <span key={f.face} className="flex items-baseline gap-1.5">
          {i > 0 && <span aria-hidden>·</span>}
          <Link
            to="/s/$"
            params={{ _splat: "" }}
            search={f.face === "session" ? {} : { face: f.face }}
            className={face === f.face ? "font-semibold text-ground-ink underline decoration-2 underline-offset-4" : "hover:text-ground-ink hover:underline"}
          >
            {f.label}
          </Link>
        </span>
      ))}
      {!onHome && <span className={work === "exploring" ? "italic" : ""}>· {words}</span>}
    </span>
  );
}

/** The gear (tarpaulin): what the bar held that isn't for every minute. The icons' credits
 * (serge), the repository and the guide from the record's own links, and the record itself. */
function Gear() {
  const [open, setOpen] = useState(false);
  const home = useQuery(pageQuery("local", ""));
  const links = home.data?.page.links ?? [];
  const repository = links.find((l) => l.rel.includes("repository"));
  const guide = links.find((l) => l.rel.includes("help"));
  const item = "block rounded px-2 py-1 text-left text-ink-soft hover:bg-stone-100";
  return (
    <span className="relative">
      <button type="button" onClick={() => setOpen(!open)} title="The record, the repository, the guide, credits" className="rounded px-1.5 hover:bg-ground-strong hover:text-ground-ink">
        <Icon name="gear" className="mr-1" />more
      </button>
      {open && (
        <span className="absolute bottom-full right-0 mb-1.5 flex w-56 flex-col rounded-lg border border-stone-300 bg-white p-1.5 shadow-xl" onClick={() => setOpen(false)}>
          <a className={item} href="/" target="_blank" rel="noreferrer">the record <Icon name="external" /></a>
          {guide && <Link className={item} to="/s/$" params={{ _splat: resolvePath("", guide.href) }}>the guide</Link>}
          {repository && <a className={item} href={repository.href} target="_blank" rel="noreferrer">the repository <Icon name="external" /></a>}
          <a className={item} href="/s/credits" target="_blank" rel="noreferrer">credits for the icons <Icon name="external" /></a>
          <a className={item} href="/s/licenses.txt" target="_blank" rel="noreferrer">licences: fonts, code colours <Icon name="external" /></a>
        </span>
      )}
    </span>
  );
}
