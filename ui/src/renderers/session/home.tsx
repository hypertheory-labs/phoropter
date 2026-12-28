// Part of the session (bolting): the home: the row of choices with nothing chosen, the form for a new focus, the lens list, and the home's router.

import { act, actSelector, asStop, stopSelector } from "../../app/stops.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { pageQuery } from "../../app/api.ts";
import { HyperLink, PageContext, PanelContext, resolveHref, usePageContext } from "../../app/links.tsx";
import { SafeHtml } from "../../app/SafeHtml.tsx";
import { prefix, readerDraws, reading } from "../../app/reader.ts";
import { resolvePath } from "../../lens/resolve.ts";
import { cursorNow, dropCursor, step, useKeys } from "../../app/keys.tsx";
import { type Command, display, keyOf } from "../../app/keymap.ts";
import { say } from "../../app/status.ts";
import { items, text } from "../../microdata/microdata.ts";
import { GenericItem } from "../generic.tsx";
import { lensPath, post, useLensList } from "../lenses.tsx";
import { register, type RendererProps } from "../registry.tsx";
import { Icon } from "../../app/Icon.tsx";
import { button, primary, useSetFocus } from "./shared.tsx";
import { stackHref, Panels } from "./panels.tsx";
import { faceFrom, GatherRoot, viewsListPath, questionsListPath } from "./gathering.tsx";

// a new focus

/** The form for a new focus: its lens, made and focused, which opens the session. */
export function Start() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [direction, setDirection] = useState("");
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
  return (
    <form
      className="space-y-3"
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
      <textarea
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
      <button type="submit" className={primary} disabled={begin.isPending || !name.trim()}>Start the session</button>
    </form>
  );
}

// the doors (tammy; a row of pictures since kantha): with no draft and no focus, choose

/** One row of the docs door: a doc's title, and its line under it; enter opens it to read alone. */
function DocRow({ title, opening, go }: { title: ReactNode; opening?: ReactNode; go: () => void }) {
  return (
    <li {...asStop}>
      <button
        type="button"
        {...act("open")}
        onClick={go}
        className="flex w-full flex-col rounded px-2 py-1 text-left hover:bg-stone-200/60 focus:bg-stone-200/60 focus:outline-none"
      >
        <span className="font-medium">{title}</span>
        {opening && <span className="line-clamp-2 text-label text-ink-soft">{opening}</span>}
      </button>
    </li>
  );
}

const indexPath = "docs/index/";

/**
 * The docs (mantua): with a docs/index.md, the index itself (tussah), drawn under its own page's
 * address so its links resolve as they do there; each item that links a doc is a stop. Without one,
 * the record's docs/ list, each with its first sentence. A doc opens alone, in one pane, to read.
 */
export function DocsDoor() {
  const router = useRouter();
  const list = useQuery(pageQuery("local", "docs/"));
  const docs = list.data?.page.main ? items(list.data.page.main, "guide") : [];
  if (list.isPending) return <p className="text-detail text-ink-faint">Reading the docs…</p>;
  const indexed = docs.some((d) => /(^|\/)docs\/index\/$/.test(text(d, "url") ?? ""));
  if (indexed) return <IndexDoor />;
  // Without an index, phoropter's guide goes last, as the record's home has it.
  const own = (d: (typeof docs)[number]) => /(^|\/)guide\/$/.test(text(d, "url") ?? "") ? 1 : 0;
  const rows = [...docs].sort((a, b) => own(a) - own(b)).map((d) => ({ title: text(d, "title") ?? "", opening: text(d, "opening") ?? "", path: resolvePath("docs/", text(d, "url") ?? "") }));
  if (!rows.some((r) => /(what-phoropter-is|^about)\/$/.test(r.path))) {
    rows.push({ title: "What phoropter is", opening: "what the tool serving these pages is for, and what it isn't.", path: "about/" });
  }
  return (
    <ul className="text-detail">
      {rows.map((d) => <DocRow key={d.path} title={d.title} opening={d.opening} go={() => router.navigate({ href: `/s/${d.path}` })} />)}
    </ul>
  );
}

/** docs/index.md, as written: its prose as prose, and each list item that links somewhere a row. */
function IndexDoor() {
  const router = useRouter();
  const ctx = usePageContext();
  const page = useQuery(pageQuery("local", indexPath));
  const main = page.data?.page.main;
  const item = main?.element.getAttribute("itemprop") === "guidePage" ? main : undefined;
  if (page.isPending) return <p className="text-detail text-ink-faint">Reading the docs…</p>;
  const prose = item?.element.querySelector(".guide-text");
  if (!item || !prose) return <p className="text-detail text-ink-faint">The docs' index couldn't be read.</p>;
  const here = { ...ctx, path: indexPath };
  const go = (href: string) => {
    const target = resolveHref(here, href);
    const path = target.href.slice("/s/".length);
    // The reader hands anything that isn't a doc to the record's own page (aerophane).
    if (target.internal && reading && !readerDraws(path)) location.href = `${prefix}/${path}`;
    else if (target.internal) router.navigate({ href: target.href });
    else globalThis.open(target.href, "_blank", "noreferrer");
  };
  const linksAbout = Array.from(prose.querySelectorAll("a")).some((a) => /(what-phoropter-is|^(\.\.\/)*about)\/$/.test(a.getAttribute("href") ?? ""));
  return (
    <PageContext.Provider value={here}>
      <article className="space-y-3">
        <h1 className="text-title font-semibold">{text(item, "title")}</h1>
        {Array.from(prose.children).map((b, i) => b.localName === "ul" || b.localName === "ol"
          ? <IndexList key={i} list={b} go={go} />
          : <SafeHtml key={i} element={wrap(b)} className="reading text-ink" />)}
        {/* "What phoropter is" is every site's, so it's here when the index doesn't link it. */}
        {!linksAbout && (
          <ul className="text-detail">
            <DocRow title="What phoropter is" opening="what the tool serving these pages is for, and what it isn't." go={() => router.navigate({ href: "/s/about/" })} />
          </ul>
        )}
      </article>
    </PageContext.Provider>
  );
}

/** A block of the index, in a box of its own, since SafeHtml draws an element's contents. */
const wrap = (b: Element) => {
  const box = document.createElement("div");
  box.appendChild(b.cloneNode(true));
  return box;
};

/** A list in the index: an item whose first thing is a link is a row, titled by the link and lined by
 * the rest; one with a link further in is prose that's a stop; one with no link is only prose. */
function IndexList({ list, go }: { list: Element; go: (href: string) => void }) {
  return (
    <ul className="-mx-2 text-detail">
      {Array.from(list.children).map((li, i) => {
        const a = li.querySelector("a[href]");
        const href = a?.getAttribute("href");
        if (!a || !href) return <li key={i} className="ml-7 list-disc py-1"><SafeHtml element={li} as="span" className="reading" /></li>;
        // A link further in (software-center's "**You've come to review it:** Start here, …"): the item
        // as written, a stop all the same, and enter follows its first link.
        if (li.firstChild !== a) {
          return (
            <li key={i} {...asStop} className="ml-7 list-disc rounded py-1">
              <span {...act("open")} onClick={(e) => (e.target as Element).closest("a") || go(href)} className="cursor-pointer">
                <SafeHtml element={li} as="span" className="reading" />
              </span>
            </li>
          );
        }
        const rest = li.cloneNode(true) as Element;
        rest.removeChild(rest.firstChild!);
        if (rest.firstChild?.nodeType === 3) rest.firstChild.textContent = rest.firstChild.textContent!.replace(/^\s*:\s*/, "");
        const line = rest.textContent?.trim() ? <SafeHtml element={rest} as="span" /> : undefined;
        return <DocRow key={i} title={<SafeHtml element={a} as="span" />} opening={line} go={() => go(href)} />;
      })}
    </ul>
  );
}

/** Every lens, one line each; enter or a click makes it the focus, which opens the session. */
export function LensDoor() {
  const list = useLensList();
  const setFocus = useSetFocus();
  const lenses = list.data?.lenses ?? [];
  if (list.isPending) return <p className="text-detail text-ink-faint">Reading your lenses…</p>;
  if (!lenses.length) return <p className="text-detail text-ink-faint">No lenses yet: create a new focus, and it makes one.</p>;
  return (
    <ul className="text-detail">
      {lenses.map((l) => (
        <li key={l.file} {...asStop}>
          <button
            type="button"
            {...act("open")}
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

const doors = [
  // mantua: the docs first, and the default, as the record's home starts with them.
  { icon: "home-docs", title: "Read the docs", line: "Start with what's written down.", size: "4rem" },
  { icon: "home-create", title: "Create a new focus", line: "Say where you're heading.", size: "4rem" },
  // Drawn with a thinner line than the others, so a little larger to match.
  { icon: "home-focus", title: "Focus on a lens", line: "Pick up one you already have.", size: "4.5rem" },
  { icon: "home-explore", title: "Go explore", line: "Find something worth focusing on.", size: "4rem" },
];
const docsDoor = 0, create = 1;

/**
 * Home with nothing chosen (kantha, then tussah): the doors in a column on the left, and what the
 * current one leads to beside it, at full width. j/k along the doors, l or enter in, h from inside
 * back to the door. In a narrow window the column is a row above.
 */
export function Doors(_: { lenses: number }) {
  const router = useRouter();
  const keys = useKeys();
  const [at, setAt] = useState(docsDoor);
  const column = useRef<HTMLDivElement>(null);
  const beside = useRef<HTMLDivElement>(null);
  const tab = (i: number) => column.current?.querySelector<HTMLElement>(`[data-door="${i + 1}"]`);
  const shown = (i: number) => beside.current?.children[i];

  /** To the column, on this door. */
  const choose = (i: number) => {
    dropCursor();
    setAt(i);
    tab(i)?.focus();
  };
  /** Into what's beside it, once it's drawn: the box, or the first stop. */
  const goIn = (i: number) => {
    setAt(i);
    dropCursor();
    requestAnimationFrame(() => {
      if (i === create) shown(i)?.querySelector("textarea")?.focus();
      else if (shown(i)?.querySelector(stopSelector)) step(1);
      else tab(i)?.focus();
    });
  };

  useEffect(() => tab(at)?.focus({ preventScroll: true }), []);
  useEffect(() => {
    keys.setOwnKeys((e) => {
      const is = (c: Command, arrow?: string) => e.key === keyOf(c) || e.key === arrow;
      const cursor = cursorNow();
      if (/^[1-4]$/.test(e.key)) goIn(Number(e.key) - 1);
      else if (e.key === "i") goIn(create);
      else if (is("column.left", "ArrowLeft")) choose(at);
      else if (is("column.right", "ArrowRight")) {
        if (cursor) return false;
        if (at !== create) goIn(at);
        else say(`${display(keyOf("go"))} or i to write one.`);
      } else if (is("stop.next", "ArrowDown")) {
        if (cursor) step(1);
        else choose(Math.min(doors.length - 1, at + 1));
      } else if (is("stop.prev", "ArrowUp")) {
        if (cursor) step(-1);
        else choose(Math.max(0, at - 1));
      } else if (is("go")) {
        const focused = document.activeElement;
        if (cursor && focused === cursor) cursor.querySelector<HTMLElement>(actSelector("open"))?.click();
        else if (!focused || focused === document.body || focused === tab(at)) goIn(at);
        // Anything else with the focus is a button Tab reached, and enter is its own.
        else return false;
      } else return false;
      return true;
    });
    return () => keys.setOwnKeys(undefined);
  });

  const open = (path: string) => router.navigate({ href: stackHref("/s/", [path], "gathering") });
  return (
    <div className="-mx-6 h-[calc(100vh-2.6rem)] overflow-y-auto px-6 pb-10">
      <div className="mx-auto grid max-w-6xl gap-8 pt-8 md:grid-cols-[10rem_minmax(0,1fr)]">
        <div
          ref={column}
          role="tablist"
          aria-label="Home"
          aria-orientation="vertical"
          className="flex gap-3 md:sticky md:top-8 md:flex-col md:self-start"
        >
          {doors.map((d, i) => (
            <button
              key={d.icon}
              type="button"
              role="tab"
              id={`door-${i + 1}`}
              aria-selected={at === i}
              aria-controls={`behind-${i + 1}`}
              tabIndex={at === i ? 0 : -1}
              data-door={i + 1}
              title={d.line}
              onClick={() => choose(i)}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-3 pb-3 pt-4 text-center outline-none ring-1 transition duration-(--preview-swing) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 motion-reduce:transition-none ${
                at === i ? "bg-ground-strong text-ink ring-ground-edge" : "text-ink-soft ring-transparent hover:bg-ground-soft"
              }`}
            >
              <span className="flex h-20 items-center"><Icon name={d.icon} size={d.size} /></span>
              <span className="text-detail font-semibold">{d.title}</span>
            </button>
          ))}
        </div>
        <div ref={beside} className="max-w-3xl">
          {/* All four stay drawn, so moving along the doors loses nothing you've typed. */}
          {[
            <DocsDoor />,
            <Start />,
            <LensDoor />,
            <PanelContext.Provider value={{ open }}><GatherRoot /></PanelContext.Provider>,
          ].map((behind, i) => (
            <div key={i} id={`behind-${i + 1}`} role="tabpanel" aria-labelledby={`door-${i + 1}`} hidden={at !== i}>{behind}</div>
          ))}
        </div>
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

export function Session(props: RendererProps) {
  // The docs' reader on a built site (aerophane): its home is the docs, and nothing of the workshop's.
  if (reading) return <ReaderHome />;
  return <WorkshopHome {...props} />;
}

/** The reader's home: the docs door's content alone, and a way to the record. Enter opens the doc
 * under the cursor, as it does behind the docs door. */
function ReaderHome() {
  const keys = useKeys();
  useEffect(() => {
    keys.setOwnKeys((e) => {
      if (e.key !== keyOf("go")) return false;
      const cursor = cursorNow();
      if (!cursor || document.activeElement !== cursor) return false;
      cursor.querySelector<HTMLElement>(actSelector("open"))?.click();
      return true;
    });
    return () => keys.setOwnKeys(undefined);
  });
  return (
    <div className="-mx-6 px-6 pb-10">
      <div className="mx-auto max-w-3xl pt-8">
        <p className="mb-6 text-label text-ink-faint">
          The docs, read here. Everything else is <a href={`${prefix}/`} className="text-ink-soft underline hover:text-ink">the record</a>.
        </p>
        <DocsDoor />
      </div>
    </div>
  );
}

function WorkshopHome({ item }: RendererProps) {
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
  if (!focus) return <Doors lenses={list.data?.lenses.length ?? 0} />;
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
              <code className="font-mono text-label text-ink-faint">{l.file.replace(/^drafts\/lenses\//, "")}</code>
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
      {/* No new-lens button: a lens is made as the focus, by home's first door (shoddy). */}
    </div>
  );
}

// a new lens, in the palette now (tarpaulin)
