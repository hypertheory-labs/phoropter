// Keys (brocade): normal mode on the page, insert mode in a text box. `space` is the
// leader in normal mode, `ctrl+space` in a text box; which-key shows what follows after a
// short pause. A key acts on the current entry, the one at the top of the screen,
// outlined while which-key is open.

import { is, keyOf, merge, setKeymap } from "./keymap.ts";
import { actSelector, type KeyAction, stopSelector } from "./stops.ts";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { post } from "../renderers/lenses.tsx";
import { useLeaveSession } from "../renderers/session.tsx";
import { Library, type LibraryStart } from "./Library.tsx";
import { KeyList, modeKeys, readMode, StatusLine } from "./modes.tsx";
import { pageQuery, useRefresh, useSettings } from "./api.ts";
import { reading } from "./reader.ts";
import { say } from "./status.ts";
import { Rail } from "./rail.tsx";

/** Jeff's preference: after a short pause, as nvim's which-key (brocade). */
const whichKeyDelay = 400;

export interface Binding {
  key: string;
  label: string;
  /** Offered after `ctrl+space` in a text box too. */
  insert?: boolean;
  /** Whether it applies right now; absent means always. */
  when?: () => boolean;
  run: () => void;
  /** Why this one's odd: another key does the same, or it means something else by the work (sarcenet). */
  odd?: string;
}

/** A text box that can take a reference: the note or lens being written. */
export interface Editor {
  insert(text: string): void;
  cancel(): void;
}

interface Keys {
  libraryOpen: boolean;
  setLibraryOpen(open: boolean): void;
  /** The editor last typed in, for the library's `i` and for `space c`. */
  editor: Editor | undefined;
  setEditor(editor: Editor | undefined): void;
  /** The lens whose page is open, for the library's `a`. */
  openLens: string | undefined;
  setOpenLens(file: string | undefined): void;
  /** The session's panels, while they're on the screen (matelasse): `h`/`l` and `backspace`. */
  setPanels(panels: Panels | undefined): void;
  /** A page's own bare keys, asked first (kantha: home's row of choices); true when it took it. */
  setOwnKeys(own: ((e: KeyboardEvent) => boolean) | undefined): void;
  /** The library, opened a particular way: on the lenses, or by `/`, ready to type (gazar). */
  openLibrary(start: LibraryStart): void;
}

/** What the session's panels do for keys, Niri's way: a row of columns, one current. */
export interface Panels {
  move(d: 1 | -1): void;
  /** Closes the second panel; false at panel 1. */
  close(): boolean;
  /** Back to the start of the trail: the root and the column it opened first (wincey). */
  home?(): void;
  /** `$` (broadcloth): to the end of the trail, its last column. */
  end?(): void;
  /** `/` (tobine): filter the current column when it's a list; else the palette, ready to type (gazar). */
  find?(): void;
  /** `s` (chambord): the current list's next order. */
  sort?(): void;
}

/** The keys with no leader, by mode and place, are `modeKeys` in modes.tsx (sarcenet). */

const KeysContext = createContext<Keys | undefined>(undefined);

export function useKeys(): Keys {
  const keys = useContext(KeysContext);
  if (!keys) throw new Error("useKeys outside KeysProvider");
  return keys;
}

const typing = (el: Element | null) =>
  !!el && (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement || el instanceof HTMLSelectElement ||
    (el as HTMLElement).isContentEditable);

/** Where `j`/`k` move: the current panel's entries, when the session's panels are up, else the page's. */
const scope = (): ParentNode => document.querySelector("[data-panel-current]") ?? document;
const blocks = () => Array.from(scope().querySelectorAll<HTMLElement>(stopSelector)).filter((b) => !b.closest("[hidden]"));

/** The entry `j`/`k` chose (shantung), kept until a new page. */
let cursor: HTMLElement | undefined;

/** The event the cursor sends when it moves, and where it is now (tobine: the preview follows it). */
export const cursorMoved = "phoropter:cursor";
export const cursorNow = () => (cursor?.isConnected ? cursor : undefined);
/** Where the cursor was in each panel, so coming back with `h`/`l` lands there again. */
const lastIn = new WeakMap<Element, HTMLElement>();

/**
 * The cursor is the browser's focus (roving focus): a stop takes the focus, so Tab goes on
 * from it through its own buttons, and a screen reader is where the cursor is. `take` is
 * false when the focus is already inside the stop (Tab got there first); `still` leaves the
 * panel scrolled where it is (perse).
 */
function setCursor(el: HTMLElement | undefined, take = true, still = false) {
  cursor?.classList.remove("key-cursor");
  cursor = el;
  // The trail's preview follows the cursor (tobine).
  dispatchEvent(new CustomEvent(cursorMoved));
  if (!el) return;
  el.classList.add("key-cursor");
  const panel = el.closest("[data-panel]");
  if (panel) lastIn.set(panel, el);
  if (!take) return;
  if (!el.hasAttribute("tabindex")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  if (still) return;
  // In a panel, only the panel scrolls: the row of panels stays where it is.
  const pane = el.closest<HTMLElement>("[data-panel-scroll]");
  if (pane) {
    const top = el.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    if (top < 16 || top > pane.clientHeight - 48) pane.scrollBy({ top: top - 48, behavior: "smooth" });
    return;
  }
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - 56, behavior: "smooth" });
}

/** What a key acts on: the cursor, or with none, the entry at the top of the screen. In a panel,
 * only the cursor: with none there, the keys are the page's own (perse). */
function currentBlock(): HTMLElement | undefined {
  if (cursor?.isConnected && scope().contains(cursor)) return cursor;
  if (document.querySelector("[data-panel-current]")) return undefined;
  return blocks().find((b) => b.getBoundingClientRect().bottom > 72);
}

/**
 * The stop the cursor starts on in a panel it hasn't been in (perse): the one that opened the
 * next column (a trail reloaded, then `h`), else the entry the panel's address names, else the first stop on the screen, where the panel already is. None on the
 * screen, no cursor, until `j`.
 */
function arrival(panel: Element): { el?: HTMLElement; still?: boolean } {
  // The same link can be on the page twice, once outside any stop (a view's "landed since", say):
  // the first one inside a stop is where you left (damassin found it).
  const left = Array.from(panel.querySelectorAll("[data-went]")).map((w) => w.closest<HTMLElement>(stopSelector)).find((b) => b);
  if (left) return { el: left };
  const hash = panel.getAttribute("data-panel-path")?.split("#")[1];
  const named = hash && panel.querySelector(`[id="${CSS.escape(decodeURIComponent(hash))}"]`)?.closest<HTMLElement>(stopSelector);
  if (named) return { el: named };
  const pane = panel.querySelector("[data-panel-scroll]")?.getBoundingClientRect();
  if (!pane) return { el: blocks()[0] };
  const seen = blocks().map((b) => ({ b, r: b.getBoundingClientRect() })).filter(({ r }) => r.bottom > pane.top && r.top < pane.bottom - 48);
  return { el: (seen.find(({ r }) => r.top >= pane.top) ?? seen[0])?.b, still: true };
}

/**
 * After entering a panel: the cursor lands on the stop it last had there, else where you came in.
 * The panel's content may still be loading, so it looks again for a moment.
 */
export function landSoon() {
  let tries = 0;
  const tick = () => {
    if (typing(document.activeElement)) return;
    const panel = document.querySelector("[data-panel-current]");
    const back = panel && lastIn.get(panel);
    if (back?.isConnected && panel!.contains(back)) return setCursor(back);
    if (blocks().length) {
      const { el, still } = panel ? arrival(panel) : { el: blocks()[0] };
      return setCursor(el, true, still);
    }
    if (++tries < 30) setTimeout(tick, 50);
  };
  setTimeout(tick, 50);
}

/** Tab moving the focus into a stop moves the cursor with it: one cursor, never two. */
function followFocus(e: FocusEvent) {
  const el = e.target as HTMLElement | null;
  const stop = el?.closest?.<HTMLElement>(stopSelector);
  if (stop && stop !== cursor) setCursor(stop, false);
}

/** A control with the focus, inside a stop (Tab put it there): `enter` is its own. */
const controlFocused = () => {
  const a = document.activeElement as HTMLElement | null;
  return !!a && a !== cursor && !!a.closest(stopSelector) && a.matches("button, a[href], summary, [role=button]");
};

/** Takes the cursor away: the focus has gone somewhere that isn't a stop. */
export const dropCursor = () => setCursor(undefined);

/** `j`/`k`: the next or the previous entry. */
export function step(d: 1 | -1) {
  const all = blocks();
  if (!all.length) return;
  const from = cursor?.isConnected ? all.indexOf(cursor) : -1;
  const pane = document.querySelector("[data-panel-current] [data-panel-scroll]")?.getBoundingClientRect();
  if (from < 0 && pane) {
    // No cursor here yet (perse): the nearest stop from the top of what's showing, down or up.
    const below = all.findIndex((b) => b.getBoundingClientRect().top >= pane.top);
    const at = below < 0 ? all.length : below;
    return setCursor(all[Math.max(0, Math.min(all.length - 1, d > 0 ? at : at - 1))]);
  }
  const top = all.indexOf(currentBlock()!);
  const next = from < 0 ? Math.max(0, d > 0 ? top : top - 1) : from + d;
  setCursor(all[Math.max(0, Math.min(all.length - 1, next))]);
}

/** What's in a block and not in a block inside it: a stop's own, never a nested stop's. */
function own<T extends Element>(block: HTMLElement, selector: string): T | undefined {
  return Array.from(block.querySelectorAll<T>(selector)).find((el) => el.closest(stopSelector) === block);
}

/**
 * Enhance for a stop with none of its own, where its code is drawn as stops after it (a lens
 * item's panel, whose anchors are stops, crepon): the first of them, the first place it touches.
 */
function zoomAfter(block: HTMLElement): HTMLElement | undefined {
  const panel = block.closest("[data-zoom-falls-through]");
  if (!panel) return undefined;
  const all = Array.from(panel.querySelectorAll<HTMLElement>(stopSelector));
  return all.slice(all.indexOf(block) + 1).map((b) => own<HTMLElement>(b, actSelector("zoom"))).find(Boolean);
}

/**
 * The stop's buttons, in the order they're drawn (wadmal, ace-jump's way): `space` then a
 * number presses one. Nobody assigns them; which-key shows them, labelled, before you press.
 */
function stopButtons(block: HTMLElement | undefined): { el: HTMLElement; label: string }[] {
  if (!block?.isConnected) return [];
  return Array.from(block.querySelectorAll<HTMLElement>("button, summary, [role=button]"))
    .filter((el) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0)
    .map((el) => ({ el, label: (el.innerText.trim().length > 1 ? el.innerText.trim() : el.title || el.innerText.trim()).replace(/\s+/g, " ") }))
    .filter((b) => b.label)
    .slice(0, 9);
}

/** A key's target: the current stop's own action, or the page's own when no stop is under the
 * cursor. A stop without the action does nothing: the key never reaches past it to the page's
 * button, which did something else, silently (sacking). */
function press(action: KeyAction): boolean {
  const panel = document.querySelector("[data-panel-current]");
  // A stop the cursor is on keeps the key; with no cursor placed, the page's own action answers.
  const onStop = !!cursor?.isConnected && scope().contains(cursor);
  const block = currentBlock();
  const ownAction = block &&
    (own<HTMLElement>(block, actSelector(action)) ??
      // An entry's code is drawn as stops inside it: z on the entry enhances the first (wadmal).
      (action === "zoom" ? block.querySelector<HTMLElement>(actSelector("zoom")) ?? zoomAfter(block) : undefined));
  const button = ownAction ?? (onStop ? undefined : (panel ?? document).querySelector<HTMLElement>(`[data-page-actions] ${actSelector(action)}`));
  button?.click();
  return !!button;
}

export function KeysProvider({ children }: { children: ReactNode }) {
  // A person's own bindings (genappe), from the settings file's "keys", held to the table's
  // rules: a bad one is dropped and said on the status line, so the defaults always work.
  const settings = useSettings();
  const ownKeys = JSON.stringify(settings.data?.keys ?? {});
  useEffect(() => {
    const { keys, dropped } = merge(settings.data?.keys);
    setKeymap(keys);
    if (dropped.length) say(`Your key bindings: ${dropped.join("; ")}`);
  }, [ownKeys]);
  const router = useRouter();
  const pathname = useLocation({ select: (l) => l.pathname });
  // One site since the tabs went (tarpaulin): the record served here.
  const site = "local";
  const [libraryOpen, setLibraryOpenRaw] = useState(false);
  const [libraryStart, setLibraryStart] = useState<LibraryStart | undefined>();
  const setLibraryOpen = useCallback((open: boolean) => {
    setLibraryStart(undefined);
    setLibraryOpenRaw(open);
  }, []);
  /** The library, opened on the lenses (space F). */
  const openLibrary = (start: LibraryStart) => {
    setLibraryStart(start);
    setLibraryOpenRaw(true);
  };
  const [editor, setEditor] = useState<Editor | undefined>();
  const [openLens, setOpenLens] = useState<string | undefined>();
  const panels = useRef<Panels | undefined>(undefined);
  const pageKeys = useRef<((e: KeyboardEvent) => boolean) | undefined>(undefined);
  const setOwnKeys = useCallback((own: ((e: KeyboardEvent) => boolean) | undefined) => {
    pageKeys.current = own;
  }, []);
  const setPanels = useCallback((p: Panels | undefined) => {
    panels.current = p;
  }, []);
  const [pending, setPending] = useState<{ insert: boolean } | undefined>();
  const [showWhichKey, setShowWhichKey] = useState(false);
  const outlined = useRef<HTMLElement | undefined>(undefined);
  const focus = useQuery({
    queryKey: ["focus"],
    queryFn: async () => (await post({ action: "focus" })).file as string | null,
  });
  // No palette with nothing chosen (tammy): the doors replace it; a session or a draft keeps it.
  // A built site has no draft (aerophane): the reader doesn't ask.
  const draftUp = useQuery({ ...pageQuery("local", "draft/"), retry: false, enabled: !reading });
  const grounded = !!focus.data || (!!draftUp.data && draftUp.data.status < 400 && draftUp.data.page.kind === "draft");
  const leaveSession = useLeaveSession();
  const leave = () => focus.data ? leaveSession(focus.data) : Promise.resolve();

  const refresh = useRefresh();
  const go = useCallback((path: string) => router.navigate({ href: `/s/${path}` }), [router, site]);

  const bindings: Binding[] = [
    { key: keyOf("leader.library"), label: "the library", insert: true, when: () => grounded || libraryOpen, run: () => setLibraryOpen(!libraryOpen) },
    {
      key: keyOf("leader.note"),
      label: "note on the current entry",
      when: () => !!document.querySelector(actSelector("note")),
      run: () => press("note"),
    },
    {
      key: keyOf("leader.drop"),
      label: "drop the current item from the lens",
      when: () => !!document.querySelector(actSelector("drop")),
      run: () => press("drop"),
    },
    {
      key: keyOf("leader.copy"),
      label: "copy for agent",
      when: () => !!document.querySelector(actSelector("copy")),
      run: () => press("copy"),
    },
    { key: keyOf("leader.cancel"), label: "cancel the open editor", insert: true, when: () => !!editor, run: () => editor?.cancel() },
    // One key home (wadmal): s and f did the same; the faces are rows in the library, where
    // gathering is too (@ views, ? questions), so v and q are gone.
    { key: keyOf("leader.home"), label: focus.data ? "home: the session" : "home", run: () => go("") },
    // Leaving is deliberate (tammy): it asks, by name. `l`, since shift owns the capitals (barege).
    { key: keyOf("leader.leave"), label: "leave the session", when: () => !!focus.data, run: () => void leave() },
    { key: keyOf("leader.refresh"), label: "refresh", insert: true, run: refresh },
  ];
  const latest = useRef(bindings);
  latest.current = bindings;
  const latestRefresh = useRef(refresh);
  latestRefresh.current = refresh;

  const clear = useCallback(() => {
    setPending(undefined);
    setShowWhichKey(false);
    outlined.current?.classList.remove("key-target");
    outlined.current = undefined;
  }, []);

  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setShowWhichKey(true), whichKeyDelay);
    return () => clearTimeout(t);
  }, [pending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inBox = typing(document.activeElement);
      // cmd+R (ctrl+R off the Mac) refreshes the page, not the app (boucle).
      if (e.key === "r" && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        clear();
        latestRefresh.current();
        return;
      }
      // A pinned look takes its own keys (zibeline).
      if (pending) {
        e.preventDefault();
        if (!pending.insert && /^[1-9]$/.test(e.key)) {
          const b = stopButtons(outlined.current)[Number(e.key) - 1];
          clear();
          b?.el.click();
          return;
        }
        const binding = latest.current.find((b) =>
          b.key === e.key && (!pending.insert || b.insert) && (!b.when || b.when())
        );
        clear();
        binding?.run();
        return;
      }
      // The library has its own keys, unless it's waiting behind a sheet.
      if (libraryOpen) return;
      const bare = !inBox && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
      if (bare && !document.querySelector("[data-zoom]") && pageKeys.current?.(e)) {
        e.preventDefault();
        return;
      }
      // ctrl+d / ctrl+u: half a screen down or up, in the current panel or the sheet (vim's).
      if (!inBox && e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "d" || e.key === "u") && !document.querySelector("[data-zoom]")) {
        e.preventDefault();
        const pane = document.querySelector<HTMLElement>("[data-panel-current] [data-panel-scroll], [data-panel-current][data-panel-scroll]");
        const by = (pane ? pane.clientHeight : innerHeight) / 2 * (e.key === "d" ? 1 : -1);
        (pane ?? window).scrollBy({ top: by, behavior: "smooth" });
        return;
      }
      if (bare && (is(e.key, "stop.next") || is(e.key, "stop.prev"))) {
        e.preventDefault();
        step(is(e.key, "stop.next") ? 1 : -1);
        return;
      }
      // The session's panels (matelasse, Niri's keys; a trail since wincey): h/l along it, enter
      // goes deeper, backspace breaks it where you are, 0 goes back to the start.
      // 0 snaps back to the start of the trail (wincey; vim's start of the line).
      if (bare && panels.current?.home && is(e.key, "trail.start")) {
        e.preventDefault();
        setCursor(undefined);
        panels.current.home();
        landSoon();
        return;
      }
      // $ goes to the end of the trail (broadcloth; vim's end of the line). A symbol typed with
      // shift is a key; only capitals are kept out of the table.
      if (!inBox && !e.ctrlKey && !e.metaKey && !e.altKey && !/^[A-Z]$/.test(e.key) && panels.current?.end && is(e.key, "trail.end")) {
        e.preventDefault();
        setCursor(undefined);
        panels.current.end();
        landSoon();
        return;
      }
      if (bare && panels.current && (is(e.key, "column.left") || is(e.key, "column.right"))) {
        e.preventDefault();
        setCursor(undefined);
        panels.current.move(is(e.key, "column.right") ? 1 : -1);
        landSoon();
        return;
      }
      if (bare && panels.current && is(e.key, "go") && cursor?.isConnected && !controlFocused()) {
        // Enter goes deeper (wincey): the stop's own open, else its link, into a new column; only
        // a stop with nothing to follow enhances.
        const link = own<HTMLElement>(cursor, "a[href]");
        if (press("open")) {
          e.preventDefault();
          setCursor(undefined);
          landSoon();
        } else if (link) {
          e.preventDefault();
          link.click();
          setCursor(undefined);
          landSoon();
        } else if (press("zoom")) {
          e.preventDefault();
        } else say("Nothing to open here.");
        return;
      }
      if (bare && panels.current && is(e.key, "go") && !cursor?.isConnected && !controlFocused()) {
        e.preventDefault();
        say("No cursor here yet: j puts it on the first stop below.");
        return;
      }
      // z enhances the stop's code, bare (wadmal): enter goes, z enhances.
      if (bare && is(e.key, "zoom") && !document.querySelector("[data-zoom]")) {
        if (press("zoom")) e.preventDefault();
        else say("Nothing to enhance here.");
        return;
      }
      // a on a page (no panels): into a lens, by the stop's "+ lens", which asks which (wadmal).
      // The panels and the sheet bring into the session themselves.
      if (bare && is(e.key, "bring") && !panels.current && !document.querySelector("[data-zoom]")) {
        if (press("lens")) e.preventDefault();
        return;
      }
      if (bare && panels.current?.sort && is(e.key, "sort")) {
        e.preventDefault();
        panels.current.sort();
        return;
      }
      if (bare && panels.current?.find && is(e.key, "find")) {
        e.preventDefault();
        setCursor(undefined);
        panels.current.find();
        return;
      }
      if (bare && panels.current && is(e.key, "close")) {
        e.preventDefault();
        setCursor(undefined);
        panels.current.close();
        return;
      }
      const leader = inBox
        ? e.key === " " && e.ctrlKey && !e.metaKey && !e.altKey
        : is(e.key, "leader") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
      if (!leader) return;
      e.preventDefault();
      setPending({ insert: inBox });
      const block = inBox ? undefined : currentBlock();
      block?.classList.add("key-target");
      outlined.current = block;
    };
    addEventListener("keydown", onKey, true);
    addEventListener("focusin", followFocus);
    return () => {
      removeEventListener("keydown", onKey, true);
      removeEventListener("focusin", followFocus);
    };
  }, [pending, libraryOpen, clear]);

  // A new page drops a half-typed leader, and the cursor.
  useEffect(() => {
    clear();
    setCursor(undefined);
  }, [pathname, clear]);

  const offered = bindings.filter((b) => (!pending?.insert || b.insert) && (!b.when || b.when()));

  return (
    <KeysContext.Provider value={{ libraryOpen, setLibraryOpen, editor, setEditor, openLens, setOpenLens, setPanels, setOwnKeys, openLibrary }}>
      {children}
      {pending && showWhichKey && (
        <div className="fixed bottom-4 right-4 z-50 w-96 rounded-lg border border-stone-300 bg-white p-3 shadow-xl">
          <p className="mb-2 text-label font-semibold uppercase tracking-wide text-ink-faint">
            {pending.insert ? "ctrl+space" : "space"} …
          </p>
          <ul className="space-y-1 text-detail">
            {offered.map((b) => (
              <li key={b.key} className="flex gap-3">
                <kbd className="w-5 rounded bg-stone-200 text-center font-mono text-label leading-5">{b.key}</kbd>
                <span>
                  {b.label}
                  {b.odd && <span className="text-label italic text-amber-700"> · {b.odd}</span>}
                </span>
              </li>
            ))}
          </ul>
          {!pending.insert && stopButtons(outlined.current).length > 0 && (
            <div className="mt-2 border-t border-stone-200 pt-2">
              <p className="mb-1 text-label text-ink-faint">This stop's buttons:</p>
              <ul className="space-y-1 text-detail">
                {stopButtons(outlined.current).map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <kbd className="w-5 rounded bg-stone-200 text-center font-mono text-label leading-5">{i + 1}</kbd>
                    <span>{b.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {pending.insert ? <p className="mt-2 text-label text-ink-faint">esc closes</p> : (
            <div className="mt-2 border-t border-stone-200 pt-2">
              <p className="mb-1 text-label text-ink-faint">{readMode(libraryOpen).mode}, with no leader:</p>
              <KeyList keys={modeKeys()[readMode(libraryOpen).place]} />
              <p className="mt-1 text-label text-ink-faint">esc closes</p>
            </div>
          )}
        </div>
      )}
      {libraryOpen && <Library site={site} start={libraryStart} onClose={() => setLibraryOpen(false)} />}
      <Rail focus={focus.data} libraryOpen={libraryOpen} />
      <StatusLine libraryOpen={libraryOpen} focus={focus.data} />
    </KeysContext.Provider>
  );
}

/** For an editor: while mounted, it's the one `space c` cancels and the library's `i` inserts into. */
export function useEditor(editor: Editor | undefined) {
  const keys = useContext(KeysContext);
  const ref = useRef(editor);
  ref.current = editor;
  useEffect(() => {
    if (!keys || !editor) return;
    const stable: Editor = { insert: (t) => ref.current?.insert(t), cancel: () => ref.current?.cancel() };
    keys.setEditor(stable);
    return () => keys.setEditor(undefined);
    // Registered once per mount; the ref keeps it current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!editor]);
}

/** Inserts text at a textarea's cursor, through its React state. */
export function insertAt(el: HTMLTextAreaElement | null, value: string, set: (v: string) => void, text: string) {
  const at = el?.selectionStart ?? value.length;
  const end = el?.selectionEnd ?? at;
  set(value.slice(0, at) + text + value.slice(end));
  requestAnimationFrame(() => {
    el?.focus();
    el?.setSelectionRange(at + text.length, at + text.length);
  });
}
