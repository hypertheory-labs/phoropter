// Part of the session (bolting): the home: the doors with nothing chosen, the form for a new focus, the lens list, and the home's router.

import { asStop, act } from "../../app/stops.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { pageQuery } from "../../app/api.ts";
import { HyperLink, usePageContext } from "../../app/links.tsx";
import { useKeys } from "../../app/keys.tsx";
import { items, text } from "../../microdata/microdata.ts";
import { GenericItem } from "../generic.tsx";
import { lensPath, NewLens, post, useLensList } from "../lenses.tsx";
import { register, type RendererProps } from "../registry.tsx";
import { Icon } from "../../app/Icon.tsx";
import { button, primary, heading, gap, useSetFocus, typingNow } from "./shared.tsx";
import { asks } from "./draft.tsx";
import { stackHref, Panels } from "./panels.tsx";
import { faceFrom, viewsListPath, questionsListPath } from "./gathering.tsx";

// no session yet

export function Start({ embedded }: { embedded?: boolean } = {}) {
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

export function Door({ n, title, children }: { n: number; title: string; children: ReactNode }) {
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
export function LensDoor() {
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

export function Doors() {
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
export function OldFace({ face }: { face: "views" | "questions" }) {
  const router = useRouter();
  useEffect(() => {
    router.navigate({ href: stackHref("/s/", [face === "views" ? viewsListPath : questionsListPath], "gathering"), replace: true });
  }, [face]);
  return null;
}

// the home

export function Session({ item }: RendererProps) {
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
