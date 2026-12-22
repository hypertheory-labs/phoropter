// Part of the session (bolting): weighing: the raised sheet, bringing into the session, and the held look.

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { pageQuery } from "../../app/api.ts";
import { PageContext, PanelContext } from "../../app/links.tsx";
import { contextFor, PageBody } from "../../app/PageView.tsx";
import { useKeys } from "../../app/keys.tsx";
import { items, text } from "../../microdata/microdata.ts";
import { lensFileAt, post } from "../lenses.tsx";
import { ItemView } from "../registry.tsx";
import { Icon } from "../../app/Icon.tsx";
import { gap, typingNow } from "./shared.tsx";
import { stackFrom, stackHref, PanelPage, useColumns, Panel } from "./panels.tsx";
import { faceFrom } from "./gathering.tsx";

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

export type Bring = { plan: string; entry?: { kind: string; title: string } } | { reference: string };

/** What bringing a page (and the entry its `#hash` names) into a lens would append. */
export function bringFor(data: Awaited<ReturnType<NonNullable<ReturnType<typeof pageQuery>["queryFn"]>>> | undefined, hash?: string): Bring | undefined {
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
export function useBring(site: string, path: string, focus?: string) {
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
export function cursorPath(site: string, within = "[data-sheet]"): string | undefined {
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

export function useRaised(): [string[], (next: string[]) => void] {
  const router = useRouter();
  const location = useLocation();
  return [
    raisedFrom(location.search),
    (next) => router.navigate({ href: stackHref(location.pathname, stackFrom(location.search), faceFrom(location.search), next) }),
  ];
}


/** What you're weighing, raised: a link followed out of the work, a library row, the draft. `esc` steps back. */
export function RaisedSheet({ site, trail, setTrail, focus }: { site: string; trail: string[]; setTrail: (t: string[]) => void; focus?: string }) {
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
export function BringKey({ site, path, focus }: { site: string; path: string; focus: string }) {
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


// the held look (tussah): while shift is held, what a link names, over the panels; let go and it's gone

/** The link a look is of: the one under the pointer, else the first link of the entry under the cursor. */
export function lookTarget(pointer: { x: number; y: number } | undefined): HTMLAnchorElement | undefined {
  const under = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLAnchorElement>("a[href]");
  if (under) return under;
  return document.querySelector<HTMLAnchorElement>(".key-cursor a[href]") ?? undefined;
}

/** What a held shift looks at: a page the link names, or, with no link, the stop itself, wide. */
export type Looked = { path: string } | { stop: HTMLElement; pinned?: boolean };

/** The stop under the pointer, else the cursor's. */
export function stopTarget(pointer: { x: number; y: number } | undefined): HTMLElement | undefined {
  const under = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>("[data-panel] [data-entry-block]");
  return under ?? document.querySelector<HTMLElement>("[data-panel] .key-cursor") ?? undefined;
}

/** A held look; `P` while looking pins it, and a pinned look is weighed: a page is raised in
 * the sheet, a stop stays until `esc` (zibeline). */
export function useHeldLook(site: string, raise: (path: string) => void): [Looked | undefined, (l: Looked | undefined) => void] {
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
export function StopLook({ stop, pinned, onClose }: { stop: HTMLElement; pinned?: boolean; onClose: () => void }) {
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
export function Look({ site, path, focus }: { site: string; path: string; focus?: string }) {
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
