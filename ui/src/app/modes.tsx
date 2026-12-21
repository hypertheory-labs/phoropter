// The modes and the work (sarcenet): what the hands are doing (Normal, Insert, Weighing,
// Looking) and what for (a session, tending views, sorting questions, exploring), named on
// the mode line. It changes no key: it lists what each does now, by place, and marks the
// keys that share an act with another, or mean something else by the work.

import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { pageQuery } from "./api.ts";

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
    { key: "enter", label: "go in: open it to the right, or its code in enhance" },
    { key: "backspace", label: "close this panel" },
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
    { key: "y", label: "copy for Claude" },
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
  const face = pathname === "/s/local/" ? (search as { face?: string }).face : undefined;
  // A draft up turns the home to it: the home is the draft (drugget).
  const draft = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  const up = draft.data && draft.data.status < 400 && draft.data.page.kind === "draft";
  if (face === "views") return { work: "tending", words: "tending views" };
  if (face === "questions") return { work: "sorting", words: "sorting questions" };
  if (up && pathname === "/s/local/") return { work: "drafting", words: "drafting" };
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

const tone: Record<Mode, string> = {
  Normal: "bg-stone-700 text-white",
  Insert: "bg-emerald-600 text-white",
  Weighing: "bg-sky-600 text-white",
  Looking: "bg-violet-600 text-white",
};

export function KeyList({ keys }: { keys: ModeKey[] }) {
  return (
    <ul className="space-y-0.5 text-xs">
      {keys.map((k, i) => (
        <li key={i} className={k.odd ? "text-amber-700" : "text-stone-500"}>
          <kbd className="font-mono text-stone-700">{k.key}</kbd> {k.label}
          {k.odd && <span className="italic"> · {k.odd}</span>}
        </li>
      ))}
    </ul>
  );
}

/** One word for the mode, the context beside it, and on a click what the mode's keys do. */
export function ModeLine({ libraryOpen, focus }: { libraryOpen: boolean; focus: string | null | undefined }) {
  const { mode, place } = useMode(libraryOpen);
  const [open, setOpen] = useState(false);
  const { work, words } = useWork(focus);
  return (
    <div className="fixed bottom-3 left-3 z-[60] flex flex-col items-start gap-1.5" data-mode={mode}>
      {open && (
        <div className="w-96 rounded-lg border border-stone-300 bg-white p-3 shadow-xl">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
            {mode}, in {place}
          </p>
          <KeyList keys={modeKeys[place]} />
          <p className="mt-2 border-t border-stone-200 pt-2 text-xs text-stone-500">
            <span className="font-semibold">{words}</span>: {workAdds[work]}
          </p>
        </div>
      )}
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-stone-300 bg-white/95 py-0.5 pl-0.5 pr-3 text-xs shadow"
        title="What this mode's keys do, and what the work adds"
      >
        <span className={`rounded-full px-2 py-0.5 font-semibold uppercase tracking-wide ${tone[mode]}`}><span className="mr-1.5 inline-block rounded border border-current px-1 leading-tight">{mode[0]}</span>{mode}</span>
        <span className="text-stone-500">{place}</span>
        <span className="text-stone-300">·</span>
        <span className={work === "exploring" ? "italic text-stone-500" : "font-semibold text-stone-800"} data-work={work}>
          {words}
        </span>
      </button>
    </div>
  );
}
