// Lenses (chiffon): a lens drawn from its items, filtered by kind; "+ lens" on entries and
// plans; and the whole lens edited as markdown. The app reads lenses from drafts/lenses/
// itself (matelasse); phoropter's lens pages aren't read.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import type { LensRequest, LensSummary } from "../wire/types.ts";
import type { LensNote, NotesRequest } from "../wire/types.ts";
import { dropLensAsk, type LensItemText, type LensText, parseLens, type Place } from "../wire/lenses.ts";
import { holds, meets, near, useViews, type ViewEvidence } from "../lens/views.ts";
import { md, mdInline } from "../lens/markdown.ts";
import { type Resolved, useHeadCommit, useResolution } from "../lens/resolve.ts";
import { withZoom } from "../app/zoom.tsx";
import { useSettings } from "../app/api.ts";
import { HyperLink, PageContext, PanelContext, usePageContext } from "../app/links.tsx";
import { contextFor, PageBody } from "../app/PageView.tsx";
import { pageQuery } from "../app/api.ts";
import { items } from "../microdata/microdata.ts";
import { AnchorStops, ItemView } from "./registry.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { type Item, text } from "../microdata/microdata.ts";
import { CopyAction } from "./copy.tsx";
import { insertAt, useEditor, useKeys } from "../app/keys.tsx";
import { NoteEditor } from "./annotating.tsx";
import { EntryCode } from "./tour.tsx";
import { Icon } from "../app/Icon.tsx";

/** Whether a lens shows its items' code (bengaline): on, with a switch to read it as a list. */
const CodeShown = createContext(false);

const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-label text-ink-soft hover:bg-stone-100";
const primary = "rounded bg-stone-800 px-2 py-0.5 text-label text-white hover:bg-stone-700 disabled:opacity-50";

export async function post(body: LensRequest) {
  const res = await fetch("/api/lenses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const reply = await res.json();
  if (!res.ok) throw Object.assign(new Error(reply.error ?? `The server answered ${res.status}.`), { reply });
  return reply;
}

export const kindStyle: Record<string, string> = {
  Decision: "bg-sky-100 text-sky-800",
  Decline: "bg-rose-100 text-rose-800",
  Guess: "bg-amber-100 text-amber-800",
  Changed: "bg-violet-100 text-violet-800",
  Chose: "bg-teal-100 text-teal-800",
  Answered: "bg-emerald-100 text-emerald-800",
  Plan: "bg-stone-200 text-ink-soft",
};

// answering a lens (shalloon, then cheesecloth): notes beside the lens, in the annotating
// agreement's form, never written into it. One member leaves them; the other dissolves them.

type Section = "intro" | "closing";

interface Answering {
  /** Notes on one item or paragraph. */
  notesAt: (place: Place) => LensNote[];
  /** Every note waiting beside the lens. */
  count: number;
  /** Notes with no quote (added), and ones whose quote is gone. */
  whole: LensNote[];
  loose: LensNote[];
  write: (body: NoteAction) => Promise<void>;
  adding: boolean;
  setAdding: (open: boolean) => void;
}

type NoteAction =
  | { action: "lens-note"; place: Place; text: string }
  | { action: "lens-add"; label: string; text: string }
  | { action: "edit"; note: { heading: string; quote: string }; text: string }
  | { action: "delete"; note: { heading: string; quote: string } };

const AnsweringContext = createContext<Answering | undefined>(undefined);

/** What a drop asks: the other member does it, having read it (cheesecloth). A reason may follow. */
const dropAsk = "Drop this.";
const asksToDrop = (comment: string) => comment.startsWith(dropAsk);

const samePlace = (a: Place, b: Place) =>
  a.kind === "item" && b.kind === "item"
    ? a.reference === b.reference && a.nth === b.nth
    : a.kind === "paragraph" && b.kind === "paragraph" && a.section === b.section && a.index === b.index;

async function postNote(body: NotesRequest) {
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error ?? `The server answered ${res.status}.`);
  return reply;
}

/** A lens's notes, read through the app's server, as the lens is (matelasse). */
function useAnswering(file: string | undefined): Answering | undefined {
  const client = useQueryClient();
  const [adding, setAdding] = useState(false);
  const list = useQuery({
    queryKey: ["lens-notes", file],
    queryFn: () =>
      postNote({ target: { kind: "lens", file: file!, sha256: "" }, action: "lens-list" }) as Promise<
        { notes: LensNote[]; sha256: string }
      >,
    enabled: !!file,
  });
  if (!file || !list.data) return undefined;
  const { notes, sha256 } = list.data;
  return {
    count: notes.length,
    notesAt: (place) => notes.filter((n) => typeof n.place === "object" && samePlace(n.place, place)),
    whole: notes.filter((n) => n.place === "whole"),
    loose: notes.filter((n) => n.place === "loose"),
    write: async (body) => {
      try {
        await postNote({ target: { kind: "lens", file, sha256 }, ...body } as NotesRequest);
      } finally {
        client.invalidateQueries({ queryKey: ["lens-notes", file] });
        client.invalidateQueries({ queryKey: ["lenses-waiting"] });
      }
    },
    adding,
    setAdding,
  };
}

/** A box that writes one note, then closes. */
function Write({ label, onSave, onDone, children }: {
  label: string;
  onSave: (text: string) => Promise<void>;
  onDone: () => void;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  return (
    <NoteEditor
      label={label}
      busy={busy}
      error={error}
      onDone={onDone}
      onSave={async (t) => {
        setBusy(true);
        setError(undefined);
        try {
          await onSave(t);
          onDone();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </NoteEditor>
  );
}

/** The notes on one place, each with edit and remove. */
function PlacedNotes({ notes }: { notes: LensNote[] }) {
  const answering = useContext(AnsweringContext)!;
  const [editing, setEditing] = useState<number | undefined>();
  if (!notes.length) return null;
  return (
    <div className="my-1 space-y-1">
      {notes.map((n, i) => {
        const note = { heading: n.heading, quote: n.quote };
        return editing === i
          ? (
            <Write
              key={i}
              label={`Editing ${n.author}'s note`}
              onDone={() => setEditing(undefined)}
              onSave={(t) => answering.write({ action: "edit", note, text: t })}
            />
          )
          : (
            <div key={i} className="ml-4 rounded border-l-2 border-amber-400 bg-amber-50 px-2 py-1 text-detail">
              <div className="flex items-baseline gap-2 text-label text-amber-900">
                <span className="font-medium">{n.author}</span>
                {asksToDrop(n.comment) && <span className="rounded bg-rose-100 px-1 text-rose-800">asks to drop</span>}
                <span className="ml-auto flex gap-1">
                  <button type="button" className={button} onClick={() => setEditing(i)}><Icon name="edit" className="mr-1" />edit</button>
                  <button type="button" className={button} onClick={() => answering.write({ action: "delete", note })}>
                    remove
                  </button>
                </span>
              </div>
              {n.comment !== dropAsk && (
                <p className="whitespace-pre-wrap">{asksToDrop(n.comment) ? n.comment.slice(dropAsk.length).trim() : n.comment}</p>
              )}
            </div>
          );
      })}
    </div>
  );
}

/** "note" (or "reply") and "drop" for one place; both leave a note. */
function PlaceActions({ place, noteLabel, onNote, className }: {
  place: Place;
  noteLabel: string;
  onNote: () => void;
  className?: string;
}) {
  const answering = useContext(AnsweringContext);
  const [error, setError] = useState<string | undefined>();
  if (!answering) return null;
  const asked = answering.notesAt(place).some((n) => asksToDrop(n.comment));
  return (
    <span className={`flex items-baseline gap-1 ${className ?? ""}`}>
      <button type="button" className={button} onClick={onNote} data-key-action="note"><Icon name="note" className="mr-1" />{noteLabel}</button>
      <button
        type="button"
        className={button}
        disabled={asked}
        title="Leaves a note asking for it to be dropped"
        onClick={() => answering.write({ action: "lens-note", place, text: dropAsk }).catch((e) => setError(e.message))}
        data-key-action="drop"
      >
        <Icon name="drop" className="mr-1" />drop
      </button>
      {error && <span className="text-label text-rose-700">{error}</span>}
    </span>
  );
}

/** At the lens's end: the added notes, and the box that adds one, with a label. */
function Add() {
  const answering = useContext(AnsweringContext);
  const [label, setLabel] = useState("Reply");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (answering?.adding) ref.current?.scrollIntoView({ block: "center" });
  }, [answering?.adding]);
  if (!answering) return null;
  return (
    <div ref={ref} className="space-y-1 py-2" data-entry-block>
      <PlacedNotes notes={answering.whole} />
      {answering.adding
        ? (
          <Write
            label="A note for the lens as a whole. It starts with its label."
            onDone={() => answering.setAdding(false)}
            onSave={(t) => answering.write({ action: "lens-add", label, text: t })}
          >
            <label className="flex items-baseline gap-2 text-label text-amber-900">
              label
              <input
                list="lens-labels"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-32 rounded border border-stone-300 bg-white px-1 py-0.5"
              />
              <datalist id="lens-labels">
                {["Reply", "Watch", "Noticed", "Turned", "Tried"].map((l) => <option key={l} value={l} />)}
              </datalist>
            </label>
          </Write>
        )
        : <button type="button" className={button} onClick={() => answering.setAdding(true)} data-key-action="note">add</button>}
    </div>
  );
}

/** A label at a paragraph's start: a few words, an optional (source), a colon (tattersall). */
export const labelled = /^([A-Z][\w'’ ]{0,30}?)(\s*\([^)]*\))?:\s+/;

/** A lens's intro or closing; on the local lens's page, each paragraph a stop (tattersall). */
function Prose({ blocks, section }: { blocks: string[]; section: Section }) {
  const answering = useContext(AnsweringContext);
  if (!blocks.length) return null;
  if (!answering) return <SafeHtml element={md(blocks.join("\n\n"))} className="text-ink-soft" />;
  return (
    <div className="text-ink-soft">
      {blocks.map((b, i) => {
        // A block is one paragraph, list or fence: its first element is what's drawn.
        const el = md(b);
        return <Paragraph key={i} element={el.children.length === 1 ? el.firstElementChild! : el} section={section} index={i} />;
      })}
    </div>
  );
}

function Paragraph({ element, section, index }: { element: Element; section: Section; index: number }) {
  const answering = useContext(AnsweringContext)!;
  const [replying, setReplying] = useState(false);
  const starts = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  const place: Place = { kind: "paragraph", section, index, starts };
  // The label leaves the text for a chip, when it's in the paragraph's first words.
  let shown = element;
  let label: { word: string; source?: string } | undefined;
  const first = element.firstChild;
  const m = first?.nodeType === 3 ? labelled.exec(first.textContent ?? "") : null;
  if (m) {
    label = { word: m[1], source: m[2]?.trim() };
    shown = element.cloneNode(true) as Element;
    shown.firstChild!.textContent = (first!.textContent ?? "").slice(m[0].length);
  }
  return (
    <div className="my-2 rounded py-0.5" data-entry-block>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {label && (
            <span className="mr-1.5 rounded bg-stone-200 px-1.5 py-0.5 text-label font-semibold text-ink-soft" title={label.source}>
              {label.word}
            </span>
          )}
          <SafeHtml element={shown} as="span" />
          {label?.source && <span className="ml-1 text-label text-ink-faint">{label.source}</span>}
        </div>
        <PlaceActions place={place} noteLabel="reply" onNote={() => setReplying(true)} className="prose-actions shrink-0" />
      </div>
      <PlacedNotes notes={answering.notesAt(place)} />
      {replying && (
        <Write
          label="A note on this paragraph. It goes in the lens's notes, quoting it."
          onDone={() => setReplying(false)}
          onSave={(t) => answering.write({ action: "lens-note", place, text: t })}
        />
      )}
    </div>
  );
}

// one item of a lens (matelasse: from the file, its reference resolved through phoropter's links)

const viewStyle = "bg-indigo-100 text-indigo-800";

function LensItem({ item, resolved, why, alsoUnder, asHead }: {
  item: LensItemText;
  resolved: Resolved;
  /** It names the group it heads, which shows its title: only its note and actions here. */
  asHead?: boolean;
  /** In a view's group: why it's there. */
  why?: string[];
  /** The other groups it falls in. */
  alsoUnder?: string[];
}) {
  const ctx = usePageContext();
  const [noting, setNoting] = useState(false);
  const codeShown = useContext(CodeShown);
  const answering = useContext(AnsweringContext);
  const head = useHeadCommit(ctx.site);
  const location = useLocation();
  const router = useRouter();
  const place: Place = { kind: "item", reference: item.reference, nth: item.nth };
  const chip = (label: string, style: string) => (
    <span className={`rounded px-1.5 py-0.5 text-label font-semibold ${style}`}>{label}</span>
  );
  return (
    <div className="space-y-1 border-b border-stone-100 py-2" data-entry-block>
      <div className={asHead ? "hidden" : "flex flex-wrap items-baseline gap-2"}>
        {resolved.kind === "entry" && (
          <>
            {chip(resolved.entryKind, kindStyle[resolved.entryKind] ?? "bg-stone-100")}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
            <span className="text-label text-ink-faint">in {resolved.plan}</span>
            {resolved.open && <span className="rounded bg-stone-100 px-1 text-label">open</span>}
          </>
        )}
        {resolved.kind === "plan" && (
          <>
            {chip("Plan", kindStyle.Plan)}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
            <span className="text-label text-ink-faint">{resolved.plan}, whole</span>
          </>
        )}
        {item.isNew && (
          <>
            {chip("View to take", "border border-dashed border-indigo-400 text-indigo-800")}
            <code className="text-detail">{item.reference}</code>
          </>
        )}
        {resolved.kind === "view" && (
          <>
            {chip("View", viewStyle)}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
          </>
        )}
        {resolved.kind === "code" && (
          <>
            {chip("Code", "bg-stone-800 text-stone-100")}
            <code className="text-detail">{resolved.file}</code>
            {head && (
              <a
                className={button}
                href={`${location.pathname}${withZoom(location.searchStr, { file: resolved.file, commit: head })}`}
                onClick={(e) => {
                  e.preventDefault();
                  router.navigate({ href: `${location.pathname}${withZoom(location.searchStr, { file: resolved.file, commit: head })}` });
                }}
                data-key-action="zoom"
              >
                enhance
              </a>
            )}
          </>
        )}
        {resolved.kind === "web" && (
          <a href={resolved.href} target="_blank" rel="noreferrer" className="text-sky-800 hover:underline">{resolved.href}</a>
        )}
        {resolved.kind === "pending" && <span className="text-detail text-ink-faint">reading…</span>}
        {resolved.kind === "problem" && !item.isNew && <span className="text-detail text-rose-700" title={resolved.problem}>{item.reference}</span>}
      </div>
      {((why && why.length > 0) || (alsoUnder && alsoUnder.length > 0)) && (
        <p className="text-label text-ink-faint">
          {why?.join("; ")}
          {alsoUnder && alsoUnder.length > 0 && <span className="ml-1 rounded bg-indigo-50 px-1 text-indigo-700">also under {alsoUnder.join(", ")}</span>}
        </p>
      )}
      {resolved.kind === "view" && resolved.sentence && !asHead && <p className="ml-4 text-detail text-ink-soft">{resolved.sentence}</p>}
      {item.note && <SafeHtml element={md(item.note)} className="ml-4 border-l-2 border-amber-300 pl-2 text-detail" />}
      {codeShown && resolved.kind === "entry" && <EntryCode href={resolved.href} />}
      <div className="flex flex-wrap items-baseline gap-2">
        {/* Under its own heading, the entry's title says it already; "copy" still carries it. */}
        {!(asHead && resolved.kind === "entry") && <code className="font-mono text-label text-ink-faint">{item.reference}</code>}
        {resolved.kind === "problem" && !item.isNew && <span className="text-label text-rose-600">{resolved.problem}</span>}
        <CopyAction fixed={item.reference} label="copy" />
        {answering && <PlaceActions place={place} noteLabel="note" onNote={() => setNoting(true)} />}
      </div>
      {answering && <PlacedNotes notes={answering.notesAt(place)} />}
      {answering && noting && (
        <Write
          label="A note on this item. It goes in the lens's notes, quoting the item's line."
          onDone={() => setNoting(false)}
          onSave={(t) => answering.write({ action: "lens-note", place, text: t })}
        />
      )}
    </div>
  );
}

// by view (the showboat): the views the lens works within, each with the items it holds;
// views to take, named "(new)", holding the items written after them; then the bucket,
// items no view of the session holds, each with a hint of the views holding it or near
// it; and the views the lens only touches. Placement is strict: a view holds an item when
// its evidence holds the entry, never just because they reach the same file.

interface Member {
  item: LensItemText;
  why: string[];
}

interface Group {
  kind: "within" | "new";
  key: string;
  title: string;
  href?: string;
  sentence?: string;
  since?: string;
  /** The item that names the view. */
  head: LensItemText;
  members: Member[];
}

interface Touched {
  view: ViewEvidence;
  members: Member[];
}

interface Arrangement {
  groups: Group[];
  bucket: { item: LensItemText; heldBy: string[]; nearTo: string[] }[];
  touches: Touched[];
}

const keyOf = (i: LensItemText) => `${i.reference}#${i.nth}`;

function arrange(lens: LensText, resolved: (r: string) => Resolved, views: ViewEvidence[]): Arrangement {
  const isViewItem = (i: LensItemText) => i.isNew || resolved(i.reference).kind === "view";
  const plain = lens.items.filter((i) => !isViewItem(i));
  const groups: Group[] = [];
  const named = new Set<string>();
  lens.items.forEach((i, at) => {
    const r = resolved(i.reference);
    if (i.isNew) {
      const members: Member[] = [];
      for (const m of lens.items.slice(at + 1)) {
        if (isViewItem(m)) break;
        members.push({ item: m, why: ["written under it"] });
      }
      groups.push({
        kind: "new",
        key: keyOf(i),
        title: i.reference.replace(/^snapshots\//, "").replace(/\.md$/, "").replace(/-/g, " "),
        head: i,
        members,
      });
      return;
    }
    if (r.kind !== "view") return;
    const v = views.find((v) => v.href === r.href);
    named.add(r.href);
    groups.push({
      kind: "within",
      key: keyOf(i),
      title: r.title,
      href: r.href,
      sentence: r.sentence,
      since: v?.since,
      head: i,
      members: v
        ? plain.flatMap((m) => {
          const why = holds(v, resolved(m.reference));
          return why.length ? [{ item: m, why }] : [];
        })
        : [],
    });
  });
  const placed = new Set(groups.flatMap((g) => g.members.map((m) => keyOf(m.item))));
  const others = views.filter((v) => !named.has(v.href));
  const bucket = plain.filter((i) => !placed.has(keyOf(i))).map((item) => {
    const r = resolved(item.reference);
    return {
      item,
      heldBy: others.filter((v) => holds(v, r).length).map((v) => v.title),
      nearTo: views.filter((v) => !holds(v, r).length && near(v, r).length).map((v) => v.title),
    };
  });
  const touches = others.flatMap((view) => {
    const members = plain.flatMap((m) => {
      const why = meets(view, resolved(m.reference));
      return why.length ? [{ item: m, why }] : [];
    });
    return members.length ? [{ view, members }] : [];
  });
  return { groups, bucket, touches };
}

const groupLabel = { within: "Working within", new: "A view to take" };

/** One line of the bucket's hint: the views that hold an item, or only reach its file. */
function hint(b: { heldBy: string[]; nearTo: string[] }): string {
  return [
    b.heldBy.length ? `held by ${b.heldBy.join(", ")}` : "",
    b.nearTo.length ? `near ${b.nearTo.join(", ")}` : "",
  ].filter(Boolean).join("; ");
}

function useArrangement(lens: LensText | undefined, resolved: (r: string) => Resolved) {
  const ctx = usePageContext();
  const { views, pending } = useViews(ctx.site);
  return { arrangement: lens && !pending ? arrange(lens, resolved, views) : undefined, pending };
}

/** The whole lens by view, every item drawn with its note and actions: the lens's own page. */
function ByView({ lens, resolved }: { lens: LensText; resolved: (r: string) => Resolved }) {
  const { arrangement } = useArrangement(lens, resolved);
  if (!arrangement) return <p className="text-detail text-ink-faint">Reading the views…</p>;
  const { groups, bucket, touches } = arrangement;
  const home = new Map<string, string>();
  for (const g of groups) for (const m of g.members) if (!home.has(keyOf(m.item))) home.set(keyOf(m.item), g.key);
  const titleOf = new Map(groups.map((g) => [g.key, g.title]));
  const elsewhere = (i: LensItemText, here: string) =>
    groups.filter((g) => g.key !== here && g.members.some((m) => keyOf(m.item) === keyOf(i))).map((g) => g.title);
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section
          key={g.key}
          className={`space-y-1 rounded-lg border p-3 ${g.kind === "within" ? "border-indigo-200 bg-white" : "border-dashed border-indigo-300 bg-indigo-50/30"}`}
        >
          <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">{groupLabel[g.kind]}</p>
          <div className="flex flex-wrap items-baseline gap-2">
            {g.href
              ? <HyperLink href={g.href} className="text-heading font-semibold text-sky-800 hover:underline">{g.title}</HyperLink>
              : <span className="text-heading font-semibold text-ink-soft">{g.title}</span>}
            {g.since && g.since !== "0" && <span className="rounded bg-amber-100 px-1 text-label text-amber-900">{g.since} landed since</span>}
          </div>
          {g.sentence && <p className="text-detail text-ink-soft">{g.sentence}</p>}
          <LensItem item={g.head} resolved={resolved(g.head.reference)} asHead />
          <div className="ml-3 border-l-2 border-indigo-100 pl-3">
            {g.members.map((m) =>
              home.get(keyOf(m.item)) === g.key
                ? <LensItem key={keyOf(m.item)} item={m.item} resolved={resolved(m.item.reference)} why={m.why} alsoUnder={elsewhere(m.item, g.key)} />
                : (
                  <p key={keyOf(m.item)} className="py-1 text-label text-ink-faint">
                    {m.item.reference} · drawn under {titleOf.get(home.get(keyOf(m.item))!)}
                  </p>
                )
            )}
            {!g.members.length && (
              <p className="py-1 text-detail text-ink-faint">{g.kind === "new" ? "Nothing written under it yet." : "It holds no item of the lens yet."}</p>
            )}
          </div>
        </section>
      ))}
      {bucket.length > 0 && (
        <section className="space-y-1 rounded-lg border border-dashed border-stone-300 bg-stone-100/50 p-3">
          <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">The bucket</p>
          <p className="text-label text-ink-faint">
            No view of this session holds these. Each is noise to drop, an anchor too weak to land, or evidence for a view nobody
            has taken.
          </p>
          {bucket.map((b) => <LensItem key={keyOf(b.item)} item={b.item} resolved={resolved(b.item.reference)} why={hint(b) ? [hint(b)] : []} />)}
        </section>
      )}
      {touches.length > 0 && (
        <section className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
          <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">Also touches</p>
          {touches.map((t) => <TouchedView key={t.view.href} touched={t} resolved={resolved} />)}
        </section>
      )}
    </div>
  );
}

function TouchedView({ touched, resolved }: { touched: Touched; resolved: (r: string) => Resolved }) {
  const { view, members } = touched;
  return (
    <div className="space-y-0.5">
      <div className="flex flex-wrap items-baseline gap-2">
        <HyperLink href={view.href} className="font-medium text-sky-800 hover:underline">{view.title}</HyperLink>
        {view.since && view.since !== "0" && <span className="rounded bg-amber-100 px-1 text-label text-amber-900">{view.since} landed since</span>}
      </div>
      <p className="text-detail text-ink-faint">{view.sentence}</p>
      <ul className="ml-3 text-detail">
        {members.map((m) => (
          <li key={keyOf(m.item)} className="text-ink-soft">
            {titleOf(m.item, resolved(m.item.reference))} <span className="text-label text-ink-faint">{m.why.join("; ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const titleOf = (item: LensItemText, r: Resolved) =>
  r.kind === "entry" || r.kind === "plan" || r.kind === "view" ? r.title : r.kind === "code" ? r.file : item.reference;

// the outline (panel 1): the session taken in at a glance, no buttons. Each line opens
// to the right, where the item's note, its actions and the thing itself are.

/** A lens item's panel address: `@item/<lens>/<which>/<reference>`. */
export const itemPanelPath = (file: string, item: LensItemText) =>
  `@item/${file.replace(/^drafts\/lenses\//, "").replace(/\.md$/, "")}/${item.nth}/${encodeURIComponent(item.reference)}`;
export function parseItemPanel(path: string): { file: string; nth: number; reference: string } | undefined {
  const m = /^@item\/([^/]+)\/(\d+)\/(.+)$/.exec(path);
  return m ? { file: `drafts/lenses/${m[1]}.md`, nth: Number(m[2]), reference: decodeURIComponent(m[3]) } : undefined;
}
/** A paragraph of a lens, in a panel (osnaburg): `@para/<lens>/<section>/<index>`. */
export const paragraphPanelPath = (file: string, section: Section, index: number) =>
  `@para/${file.replace(/^drafts\/lenses\//, "").replace(/\.md$/, "")}/${section}/${index}`;
export function parseParagraphPanel(path: string): { file: string; section: Section; index: number } | undefined {
  const m = /^@para\/([^/]+)\/(intro|closing)\/(\d+)$/.exec(path);
  return m ? { file: `drafts/lenses/${m[1]}.md`, section: m[2] as Section, index: Number(m[3]) } : undefined;
}
/** The lens as a whole, in a panel (osnaburg): what it is and what's done to it, never its contents. */
export const wholePanelPath = (file: string) => `@whole/${file.replace(/^drafts\/lenses\//, "").replace(/\.md$/, "")}`;
export function parseWholePanel(path: string): string | undefined {
  const m = /^@whole\/([^/]+)$/.exec(path);
  return m ? `drafts/lenses/${m[1]}.md` : undefined;
}
export const touchesPanelPath = (file: string) => `@touches/${file.replace(/^drafts\/lenses\//, "").replace(/\.md$/, "")}`;
export function parseTouchesPanel(path: string): string | undefined {
  const m = /^@touches\/([^/]+)$/.exec(path);
  return m ? `drafts/lenses/${m[1]}.md` : undefined;
}

export function OutlineRow({ to, chip, children, hint: h, indent, also }: {
  to: string;
  chip?: ReactNode;
  children: ReactNode;
  hint?: string;
  indent?: boolean;
  /** Acts the line keeps out of sight, for a key: a view's `z`, its takes (linsey). */
  also?: ReactNode;
}) {
  const panel = useContext(PanelContext);
  const open = panel?.next === to;
  return (
    <li data-entry-block>
      <button
        type="button"
        onClick={() => panel?.open(to)}
        data-key-action="open"
        className={`group flex w-full items-baseline gap-2 rounded px-2 py-0.5 text-left hover:bg-stone-200/60 ${indent ? "pl-6" : ""} ${
          open ? "bg-sky-100 ring-1 ring-sky-300" : ""
        }`}
      >
        {chip}
        <span className="min-w-0 flex-1">
          {children}
          {h && <span className="ml-2 text-label text-ink-faint">{h}</span>}
        </span>
      </button>
      {also && <span className="sr-only">{also}</span>}
    </li>
  );
}

/** A paragraph of the lens in the outline: read in place, and `enter` opens it to the right,
 * where it's answered (osnaburg). */
function ParagraphRow({ to, block }: { to: string; block: string }) {
  const panel = useContext(PanelContext);
  const open = panel?.next === to;
  return (
    <div
      className={`group relative -mx-1.5 cursor-pointer rounded px-1.5 py-0.5 hover:bg-stone-200/60 ${open ? "bg-sky-100 ring-1 ring-sky-300" : ""}`}
      onClick={(e) => !(e.target as HTMLElement).closest("a") && panel?.open(to)}
      data-entry-block
    >
      <LabelledBlock block={block} />
      <button
        type="button"
        data-key-action="open"
        onClick={(e) => (e.stopPropagation(), panel?.open(to))}
        className="absolute right-1 top-0.5 rounded px-1 text-label text-ink-faint opacity-0 group-hover:opacity-100 [.key-cursor>&]:opacity-100"
        title="Open it to the right, to answer it"
      >
        <Icon name="open-right" />
      </button>
    </div>
  );
}

export const smallChip = (label: string, style: string) => (
  <span className={`shrink-0 rounded px-1 text-label font-semibold ${style}`}>{label}</span>
);

function itemChip(item: LensItemText, r: Resolved) {
  if (r.kind === "entry") return smallChip(r.entryKind, kindStyle[r.entryKind] ?? "bg-stone-100");
  if (r.kind === "plan") return smallChip("Plan", kindStyle.Plan);
  if (r.kind === "code") return smallChip("Code", "bg-stone-800 text-stone-100");
  if (r.kind === "problem" && !item.isNew) return smallChip("?", "bg-rose-100 text-rose-700");
  return undefined;
}

/**
 * A paragraph of a lens's prose with its label as a chip, as the lens's page draws it
 * (tattersall): whole, or in the outline as one line, its source left for the lens's page.
 */
function LabelledBlock({ block, oneLine }: { block: string; oneLine?: boolean }) {
  const m = labelled.exec(block);
  const body = m ? block.slice(m[0].length) : block;
  return (
    <span className={`flex items-baseline gap-1.5 ${oneLine ? "min-w-0" : ""}`}>
      {m && (
        <span className="shrink-0 rounded bg-stone-200 px-1.5 text-label font-semibold text-ink-soft" title={m[2]?.trim()}>
          {m[1]}
        </span>
      )}
      <SafeHtml
        element={oneLine ? mdInline(body.replace(/\s+/g, " ")) : md(body)}
        as="span"
        className={oneLine ? "truncate text-ink-soft" : ""}
      />
    </span>
  );
}

export function LensOutline({ file }: { file: string }) {
  const ctx = usePageContext();
  const read = useLensText(file);
  const lens = read.data?.lens;
  const resolution = useResolution(ctx.site, lens?.items.map((i) => i.reference) ?? []);
  const resolved = (r: string): Resolved => resolution.get(r) ?? { kind: "pending" };
  const { arrangement } = useArrangement(lens, resolved);
  const waiting = useWaiting().has(file);
  if (!lens) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  // An item with no note says so: the why is the note under it (fustian).
  const row = (item: LensItemText, indent = false, h?: string) => (
    <OutlineRow
      key={keyOf(item)}
      to={itemPanelPath(file, item)}
      chip={itemChip(item, resolved(item.reference))}
      indent={indent}
      hint={[item.note ? "" : "no why", h ?? ""].filter(Boolean).join(" · ")}
    >
      {titleOf(item, resolved(item.reference))}
    </OutlineRow>
  );
  return (
    <div className="space-y-4">
      <ul>
        {/* The heading is the lens as a whole: enter opens what it is and what's done to it (osnaburg). */}
        <OutlineRow to={wholePanelPath(file)}>
          <span className="flex items-baseline gap-2">
            <span className="text-heading font-semibold"><SafeHtml element={mdInline(lens.title)} as="span" /></span>
            {waiting && <span className="rounded bg-amber-100 px-1.5 text-label text-amber-900">notes waiting</span>}
            <span className="ml-auto text-label text-ink-faint opacity-0 group-hover:opacity-100 [.key-cursor_&]:opacity-100"><Icon name="open-right" /></span>
          </span>
          <span className="block text-label">
            <code className="font-mono">{file.replace(/^drafts\/lenses\//, "")}</code>
            {lens.repository && <> · at <code>{lens.repository}</code></>}
          </span>
        </OutlineRow>
      </ul>
      {lens.intro.length > 0 && (
        <div className="space-y-1 text-ink-soft">
          {/* Each of the lens's paragraphs is a stop: the app owns its lenses, notes and all (zibeline). */}
          {lens.intro.map((b, i) => <ParagraphRow key={i} to={paragraphPanelPath(file, "intro", i)} block={b} />)}
        </div>
      )}
      {!arrangement && <p className="text-detail text-ink-faint">Reading the views…</p>}
      {arrangement && (
        <div className="space-y-3 text-detail">
          {(["within", "new"] as const).map((kind) => {
            const gs = arrangement.groups.filter((g) => g.kind === kind);
            if (!gs.length) return null;
            return (
              <div key={kind}>
                <p className="mb-0.5 text-label font-semibold uppercase tracking-wide text-ink-faint">
                  {kind === "within" ? "Working within" : "Views to take"}
                </p>
                <ul>
                  {gs.map((g) => (
                    <div key={g.key}>
                      <OutlineRow
                        to={g.href ? g.href.slice(1) : itemPanelPath(file, g.head)}
                        chip={smallChip(kind === "within" ? "View" : "to take", kind === "within" ? viewStyle : "border border-dashed border-indigo-400 text-indigo-800")}
                      >
                        <span className="font-medium">{g.title}</span>
                        {g.since && g.since !== "0" && <span className="ml-2 rounded bg-amber-100 px-1 text-label text-amber-900">{g.since} landed since</span>}
                      </OutlineRow>
                      {g.members.map((m) => row(m.item, true))}
                    </div>
                  ))}
                </ul>
              </div>
            );
          })}
          {arrangement.bucket.length > 0 && (
            <div>
              <p className="mb-0.5 text-label font-semibold uppercase tracking-wide text-ink-faint">The bucket</p>
              <ul>{arrangement.bucket.map((b) => row(b.item, false, hint(b)))}</ul>
            </div>
          )}
          {arrangement.touches.length > 0 && (
            <ul>
              <OutlineRow to={touchesPanelPath(file)}>
                <span className="text-ink-faint">
                  Also touches {arrangement.touches.length} {arrangement.touches.length === 1 ? "view" : "views"}:{" "}
                  {arrangement.touches.map((t) => t.view.title).join(", ")}
                </span>
              </OutlineRow>
            </ul>
          )}
          {lens.closing.length > 0 && (
            <ul className="border-t border-stone-200 pt-2">
              {lens.closing.map((b, i) => (
                <OutlineRow key={i} to={paragraphPanelPath(file, "closing", i)}>
                  <LabelledBlock block={b} oneLine />
                </OutlineRow>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** The views a lens only touches, each with the items it holds or is near: a panel of its own. */
export function TouchesPanel({ file }: { file: string }) {
  const ctx = usePageContext();
  const lens = useLensText(file).data?.lens;
  const resolution = useResolution(ctx.site, lens?.items.map((i) => i.reference) ?? []);
  const resolved = (r: string): Resolved => resolution.get(r) ?? { kind: "pending" };
  const { arrangement } = useArrangement(lens, resolved);
  if (!arrangement) return <p className="text-detail text-ink-faint">Reading the views…</p>;
  return (
    <div className="space-y-4">
      <h2 className="text-heading font-semibold">Views this session touches, but doesn't name</h2>
      {arrangement.touches.map((t) => <TouchedView key={t.view.href} touched={t} resolved={resolved} />)}
    </div>
  );
}

/** What a lens item with no note offers (fustian): a question for whoever built the lens. */
const whyAsk = "Why is this here?";
function AskWhy({ place }: { place: Place }) {
  const answering = useContext(AnsweringContext);
  const [error, setError] = useState<string | undefined>();
  if (!answering) return null;
  const asked = answering.notesAt(place).some((n) => n.comment.startsWith(whyAsk));
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-detail text-ink-faint">
      Nothing says why it's here.
      {asked
        ? <span className="text-label text-amber-800">asked</span>
        : (
          <button
            type="button"
            className={button}
            title="Leaves a note asking whoever built the lens to say why"
            onClick={() => answering.write({ action: "lens-note", place, text: whyAsk }).catch((e) => setError(e.message))}
          >
            ask why
          </button>
        )}
      {error && <span className="text-label text-rose-700">{error}</span>}
    </p>
  );
}

/** A paragraph of the lens, in a panel (osnaburg): with its reply and drop, and the notes on it. */
export function ParagraphPanel({ file, section, index }: { file: string; section: Section; index: number }) {
  const lens = useLensText(file).data?.lens;
  const answering = useAnswering(file);
  if (!lens || !answering) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  const block = lens[section][index];
  if (block === undefined) return <p className="text-detail text-rose-700">That paragraph isn't in {file} anymore.</p>;
  const el = md(block);
  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50/40 p-3">
      <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">
        In this session, {section === "intro" ? "the lens's" : "its closing"} paragraph {index + 1}
      </p>
      <AnsweringContext.Provider value={answering}>
        <div className="text-ink-soft">
          <Paragraph element={el.children.length === 1 ? el.firstElementChild! : el} section={section} index={index} />
        </div>
      </AnsweringContext.Provider>
    </section>
  );
}

/**
 * The lens as a whole, in a panel (osnaburg): what it is (its file, its commit, whether it's
 * the focus) and what's done to it (edit, a note on the whole, set down, drop), with the
 * notes on the whole. Its contents are panel 1's, so they aren't here.
 */
export function WholePanel({ file }: { file: string }) {
  const lens = useLensText(file).data?.lens;
  const answering = useAnswering(file);
  const list = useLensList();
  const [editing, setEditing] = useState(false);
  if (!lens) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  const isFocus = list.data?.focus === file;
  return (
    <section className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/40 p-3" data-entry-block>
      <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">
        {isFocus ? "In this session, the lens as a whole" : "The lens as a whole"}
      </p>
      <h2 className="text-heading font-semibold"><SafeHtml element={mdInline(lens.title)} as="span" /></h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-detail text-ink-soft">
        <dt className="text-ink-faint">file</dt>
        <dd className="flex items-baseline gap-2"><code className="font-mono">{file}</code><CopyAction fixed={file} /></dd>
        {lens.repository && <><dt className="text-ink-faint">written at</dt><dd><code>{lens.repository}</code></dd></>}
        <dt className="text-ink-faint">notes</dt>
        <dd>
          <code className="font-mono">{file.replace(/\.md$/, ".notes.md")}</code>
          {answering && answering.count === 0 && <span className="ml-2 text-ink-faint">none waiting</span>}
        </dd>
      </dl>
      {editing
        ? <LensEditor file={file} onDone={() => setEditing(false)} />
        : (
          <>
            <div className="flex flex-wrap items-baseline gap-2 text-detail" data-page-actions>
              <button type="button" className={button} onClick={() => setEditing(true)}><Icon name="edit" className="mr-1" />edit</button>
              {answering && <button type="button" className={button} onClick={() => answering.setAdding(true)}><Icon name="note" className="mr-1" />add a note</button>}
              <LensEnds file={file} answering={answering} />
            </div>
            <AnsweringContext.Provider value={answering}>
              {answering && answering.loose.length > 0 && (
                <div className="space-y-1">
                  <p className="text-label text-ink-faint">Notes whose quote isn't in the lens anymore:</p>
                  <PlacedNotes notes={answering.loose} />
                </div>
              )}
              {answering && (answering.whole.length > 0 || answering.adding) && <Add />}
            </AnsweringContext.Provider>
          </>
        )}
    </section>
  );
}

/** One item of the lens, in a panel: why it's in the session, with its actions; then the thing. */
export function LensItemPanel({ file, nth, reference }: { file: string; nth: number; reference: string }) {
  const ctx = usePageContext();
  const lens = useLensText(file).data?.lens;
  const item = lens?.items.find((i) => i.reference === reference && i.nth === nth);
  const resolution = useResolution(ctx.site, item ? [item.reference] : []);
  const answering = useAnswering(file);
  if (!lens) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  if (!item) return <p className="text-detail text-rose-700">That item isn't in {file} anymore.</p>;
  const r = resolution.get(item.reference) ?? { kind: "pending" as const };
  return (
    // z on the item, with no code of its own, opens its first anchor's (keys.tsx).
    <div className="space-y-4" data-zoom-falls-through>
      <section className="rounded-lg border border-amber-200 bg-amber-50/40 p-3">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">In this session</p>
        <AnsweringContext.Provider value={answering}>
          <CodeShown.Provider value={false}>
            <LensItem item={item} resolved={r} asHead={r.kind === "entry"} />
          </CodeShown.Provider>
          {!item.note && <AskWhy place={{ kind: "item", reference: item.reference, nth: item.nth }} />}
        </AnsweringContext.Provider>
      </section>
      <AnchorStops.Provider value>
        <ItemThing resolved={r} item={item} />
      </AnchorStops.Provider>
    </div>
  );
}

/** The thing a lens item names, drawn as its own page draws it. */
function ItemThing({ resolved, item }: { resolved: Resolved; item: LensItemText }) {
  const ctx = usePageContext();
  const head = useHeadCommit(ctx.site);
  const location = useLocation();
  const router = useRouter();
  const page = resolved.kind === "entry" || resolved.kind === "plan" || resolved.kind === "view"
    ? resolved.href.slice(1).split("#")[0]
    : undefined;
  const q = useQuery({ ...pageQuery(ctx.site, page ?? ""), enabled: !!page });
  if (resolved.kind === "code") {
    return (
      <div className="flex flex-wrap items-baseline gap-2">
        <code>{resolved.file}</code>
        {head && (
          <button
            type="button"
            className={button}
            onClick={() => router.navigate({ href: `${location.pathname}${withZoom(location.searchStr, { file: resolved.file, commit: head })}` })}
          >
            enhance
          </button>
        )}
        <HyperLink href={`/files/${resolved.file}/`} className="text-detail text-sky-800 hover:underline">its file page</HyperLink>
      </div>
    );
  }
  if (item.isNew) return <p className="text-detail text-ink-faint">A view nobody has taken yet: there's nothing to show past the lens.</p>;
  if (!page || !q.data) return null;
  const main = q.data.page.main;
  if (resolved.kind === "entry" && main) {
    const entry = items(main, "entry").find((e) => e.element.id === resolved.href.split("#")[1]);
    return (
      <PageContext.Provider value={contextFor(ctx.site, page, q.data.page, !!ctx.local)}>
        <p className="text-label text-ink-faint">
          In <HyperLink href={`/${page}`} className="text-sky-800 hover:underline">{resolved.plan}</HyperLink>:
        </p>
        {entry ? <ItemView name="entry" item={entry} /> : null}
      </PageContext.Provider>
    );
  }
  return (
    <PageContext.Provider value={contextFor(ctx.site, page, q.data.page, !!ctx.local)}>
      <PageBody page={q.data.page} />
    </PageContext.Provider>
  );
}

// a lens, read from its file

const filters: { id: string; label: string; keep: (r: Resolved) => boolean }[] = [
  { id: "all", label: "all", keep: () => true },
  { id: "decisions", label: "Decisions", keep: (r) => r.kind === "entry" && r.entryKind === "Decision" },
  { id: "declines", label: "Declines", keep: (r) => r.kind === "entry" && r.entryKind === "Decline" },
  { id: "open", label: "open guesses", keep: (r) => r.kind === "entry" && r.open },
];

/** A lens's file, from its address in the app: `lenses/<name>/`. */
export const lensFileAt = (path: string) => {
  const m = /^lenses\/([^/]+)\/$/.exec(path);
  return m ? `drafts/lenses/${decodeURIComponent(m[1])}.md` : undefined;
};
/** And back: a lens's address in the app, from its file. */
export const lensPath = (file: string) => `lenses/${file.replace(/^drafts\/lenses\//, "").replace(/\.md$/, "")}/`;

/** A lens's text and hash, read from the file. Keyed under the site's pages, so a write anywhere reads it again. */
export function useLensText(file: string | undefined) {
  return useQuery({
    queryKey: ["page", "local", "@lens", file],
    queryFn: async () => {
      const r = await post({ action: "read", file: file! });
      return { text: r.text as string, sha256: r.sha256 as string, lens: parseLens(r.text) };
    },
    enabled: !!file,
  });
}

/** Every lens, from drafts/lenses/, last touched first; and the focus. */
export function useLensList() {
  return useQuery({
    queryKey: ["page", "local", "@lenses"],
    queryFn: async () => (await post({ action: "list" })) as { lenses: LensSummary[]; focus: string | null; me: string },
  });
}

export function LensView({ file, compact, footer }: { file: string; compact?: boolean; footer?: ReactNode }) {
  const ctx = usePageContext();
  const [filter, setFilter] = useState("all");
  const [byView, setByView] = useState(true);
  const [editing, setEditing] = useState(false);
  const [codeShown, setCodeShown] = useState(true);
  const read = useLensText(file);
  const lens = read.data?.lens;
  const resolution = useResolution(ctx.site, lens?.items.map((i) => i.reference) ?? []);
  const keys = useKeys();
  const answering = useAnswering(file);

  useEffect(() => {
    keys.setOpenLens(file);
    return () => keys.setOpenLens(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);
  if (read.isError) return <p className="text-detail text-rose-700">Couldn't read {file}: {read.error.message}</p>;
  if (!lens) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  const keep = filters.find((f) => f.id === filter)!.keep;
  const resolved = (r: string): Resolved => resolution.get(r) ?? { kind: "pending" };
  return (
    <article className="max-w-4xl space-y-3">
      {/* The lens's own header is its first stop: entering lands here, Tab walks its buttons. */}
      <header className="space-y-3 rounded" data-entry-block>
      <h1 className={compact ? "text-heading font-semibold" : "text-title font-semibold"}>
        <SafeHtml element={mdInline(lens.title)} as="span" />
      </h1>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-detail text-ink-faint" data-page-actions>
        <code className="font-mono">{file}</code>
        {lens.repository && <span>repository <code>{lens.repository}</code></span>}
        <span>{lens.items.length} items</span>
        {!editing && <button type="button" className={button} onClick={() => setEditing(true)}><Icon name="edit" className="mr-1" />edit</button>}
        {answering && !editing && (
          <button type="button" className={button} onClick={() => answering.setAdding(true)}><Icon name="note" className="mr-1" />add a note</button>
        )}
        {!editing && (
          <button type="button" className={button} onClick={() => setByView(!byView)} title="How the items are arranged">
            {byView ? "as written" : "by view"}
          </button>
        )}
        {lens.items.some((i) => resolved(i.reference).kind === "entry") && !editing && (
          <button type="button" className={button} onClick={() => setCodeShown(!codeShown)}>
            {codeShown ? "hide code" : "show code"}
          </button>
        )}
        {answering && answering.count > 0 && (
          <span className="rounded bg-amber-100 px-1.5 text-label text-amber-900" title={file.replace(/\.md$/, ".notes.md")}>
            {answering.count} {answering.count === 1 ? "note" : "notes"} waiting
          </span>
        )}
        <CopyAction fixed={file} />
        {!editing && <LensEnds file={file} answering={answering} />}
      </div>
      </header>
      {editing
        ? <LensEditor file={file} onDone={() => setEditing(false)} />
        : (
          <AnsweringContext.Provider value={answering}>
            {answering && answering.loose.length > 0 && (
              <div className="space-y-1">
                <p className="text-label text-ink-faint">Notes whose quote isn't in the lens anymore:</p>
                <PlacedNotes notes={answering.loose} />
              </div>
            )}
            <Prose blocks={lens.intro} section="intro" />
            {byView && (
              <CodeShown.Provider value={codeShown}>
                <ByView lens={lens} resolved={resolved} />
              </CodeShown.Provider>
            )}
            {!byView && lens.items.length > 0 && (
              <div className="flex gap-1 text-label">
                {filters.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`rounded px-2 py-0.5 ${f.id === filter ? "bg-stone-800 text-white" : "bg-stone-200 text-ink-soft"}`}
                  >
                    {f.label} <span className="opacity-60">{lens.items.filter((i) => f.keep(resolved(i.reference))).length}</span>
                  </button>
                ))}
              </div>
            )}
            {!byView && <CodeShown.Provider value={codeShown}>
              <div>
                {lens.items.map((li) =>
                  keep(resolved(li.reference)) && (
                    <LensItem key={`${li.reference}#${li.nth}`} item={li} resolved={resolved(li.reference)} />
                  )
                )}
              </div>
            </CodeShown.Provider>}
            <Prose blocks={lens.closing} section="closing" />
            <Add />
            {!byView && footer}
          </AnsweringContext.Provider>
        )}
    </article>
  );
}

/**
 * How a lens ends (fustian): "drop this lens" leaves a note on the whole lens, carried out
 * between sessions; asking it of the focus sets the focus down too. And the focus can be set
 * down without dropping anything.
 */
function LensEnds({ file, answering }: { file: string; answering: Answering | undefined }) {
  const list = useLensList();
  const client = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState<string | undefined>();
  const isFocus = list.data?.focus === file;
  const asked = list.data?.lenses.find((l) => l.file === file)?.dropAskedBy;
  const setDown = async () => {
    await post({ action: "focus", file: null });
    client.invalidateQueries({ queryKey: ["focus"] });
    client.invalidateQueries({ queryKey: ["page", "local"] });
    router.navigate({ href: "/s/" });
  };
  return (
    <span className="flex items-baseline gap-2">
      {isFocus && <button type="button" className={button} onClick={() => setDown().catch((e) => setError(e.message))}><Icon name="set-focus-down" className="mr-1" />set the focus down</button>}
      {asked
        ? <span className="rounded bg-rose-100 px-1.5 text-label text-rose-800">{asked === list.data?.me ? "asked to drop" : `${asked} asks to drop`}</span>
        : answering && (
          <button
            type="button"
            className={button}
            title="Leaves a note on the whole lens; it's carried out between sessions, never mid-session"
            onClick={async () => {
              try {
                await answering.write({ action: "lens-add", label: "", text: dropLensAsk });
                if (isFocus) await setDown();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <Icon name="drop" className="mr-1" />drop this lens
          </button>
        )}
      {error && <span className="text-label text-rose-700">{error}</span>}
    </span>
  );
}

/** A lens on a page of its own, at its address in the app (matelasse): the app's, not phoropter's. */
export function LensScreen({ file }: { file: string }) {
  return (
    <div className="space-y-4 p-6">
      <p className="border-b border-stone-200 pb-2 text-label text-ink-faint">
        A lens, read from <code>{file}</code>: the pair's whiteboard, not testimony.
      </p>
      <LensView file={file} />
    </div>
  );
}


/** The whole lens as markdown. Saving is refused when it changed since it was read. */
function LensEditor({ file, onDone }: { file: string; onDone: () => void }) {
  const ctx = usePageContext();
  const client = useQueryClient();
  const [state, setState] = useState<{ text: string; sha256: string; original: string } | undefined>();
  const [conflict, setConflict] = useState<string | undefined>();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    post({ action: "read", file }).then((r) => setState({ text: r.text, sha256: r.sha256, original: r.text }));
  }, [file]);
  useEffect(() => {
    ref.current?.focus();
  }, [state === undefined]);
  const save = useMutation({
    mutationFn: () => post({ action: "save", file, text: state!.text, sha256: state!.sha256 }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["page", ctx.site] });
      onDone();
    },
    onError: (e: Error & { reply?: { current?: string } }) => setConflict(e.reply?.current),
  });
  // While it's open, it's the editor `space c` cancels and the library's `i` inserts into (brocade).
  useEditor(
    state && {
      insert: (t) => insertAt(ref.current, state.text, (text) => setState({ ...state, text }), t),
      cancel: () => {
        if (state.text === state.original || confirm("Throw away your changes to the lens?")) onDone();
      },
    },
  );
  if (!state) return <p className="text-detail text-ink-faint">Reading {file}…</p>;
  const cancel = () => {
    if (state.text === state.original || confirm("Throw away your changes to the lens?")) onDone();
  };
  return (
    <div className="space-y-2 rounded border border-amber-300 bg-amber-50 p-2">
      <p className="text-label text-amber-900">
        Notes go indented under their item; prose after the list is the lens's closing. ctrl+enter saves; esc leaves the
        box; ctrl+space e finds a reference.
      </p>
      <textarea
        ref={ref}
        value={state.text}
        rows={Math.max(12, state.text.split("\n").length + 2)}
        onChange={(e) => setState({ ...state, text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save.mutate();
          } else if (e.key === "Escape") {
            e.preventDefault();
            ref.current?.blur();
          }
        }}
        className="w-full rounded border border-stone-300 bg-white p-2 font-mono text-detail"
      />
      {save.error && <p className="text-label text-rose-700">{save.error.message}</p>}
      {conflict !== undefined && (
        <div className="space-y-1">
          <pre className="max-h-64 overflow-auto rounded bg-white p-2 text-label">{conflict}</pre>
          <button
            type="button"
            className={button}
            onClick={async () => {
              const r = await post({ action: "read", file });
              setState({ text: r.text, sha256: r.sha256, original: r.text });
              setConflict(undefined);
              save.reset();
            }}
          >
            start again from how it reads now
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" className={primary} disabled={save.isPending} onClick={() => save.mutate()}>Save</button>
        <button type="button" className={button} onClick={cancel} data-key-action="cancel">Cancel</button>
      </div>
    </div>
  );
}

// which lenses have notes waiting beside them

/** The lenses with notes waiting beside them. */
export function useWaiting(): Set<string> {
  const q = useQuery({
    queryKey: ["lenses-waiting"],
    queryFn: async () => new Set((await post({ action: "waiting" })).files as string[]),
  });
  return q.data ?? new Set();
}

// "+ lens"

/** Adds an entry, or the whole plan, to a lens: the last one used, another, or a new one. */
export function LensAction({ entry }: { entry?: Item }) {
  const ctx = usePageContext();
  const client = useQueryClient();
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [done, setDone] = useState<string | undefined>();
  const list = useLensList();
  const add = useMutation({
    mutationFn: (lens: { file: string } | { name: string }) =>
      post({
        action: "append",
        lens,
        plan: ctx.collect!,
        entry: entry ? { kind: text(entry, "kind") ?? "", title: text(entry, "title") ?? "" } : undefined,
      }),
    onSuccess: (r: { file: string; added: boolean }) => {
      setDone(r.added ? `added to ${r.file}` : `already in ${r.file}`);
      setOpen(false);
      setName("");
      client.invalidateQueries({ queryKey: ["page", ctx.site] });
      client.invalidateQueries({ queryKey: ["settings"] });
    },
  });
  if (!ctx.collect) return null;
  const lenses = [...(list.data?.lenses ?? [])]
    .sort((a, b) => (a.file === settings?.lastLens ? -1 : b.file === settings?.lastLens ? 1 : 0));
  return (
    <span className="relative inline-block">
      <button
        type="button"
        className={button}
        onClick={() => {
          setOpen(!open);
          setDone(undefined);
        }}
        data-key-action="lens"
        title={entry ? "Add this entry to a lens" : "Add the whole plan to a lens"}
      >
        <Icon name="add-to-lens" className="mr-1" />lens{entry ? "" : " (whole plan)"}
      </button>
      {done && <span className="ml-2 text-label text-emerald-700">{done}</span>}
      {open && (
        <div className="absolute left-0 z-30 mt-1 w-72 space-y-1 rounded border border-stone-300 bg-white p-2 shadow-lg">
          {list.isPending && <p className="text-label text-ink-faint">Reading your lenses…</p>}
          {lenses.map((l) => (
            <button
              key={l.file}
              type="button"
              disabled={add.isPending}
              onClick={() => add.mutate({ file: l.file })}
              className="block w-full rounded px-2 py-1 text-left text-detail hover:bg-stone-100"
            >
              {l.title}
              {l.file === settings?.lastLens && <span className="ml-2 text-label text-ink-faint">last used</span>}
            </button>
          ))}
          <form
            className="flex gap-1 pt-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) add.mutate({ name });
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
              placeholder="a new lens's name"
              className="min-w-0 flex-1 rounded border border-stone-300 px-2 py-0.5 text-detail"
            />
            <button type="submit" className={primary} disabled={add.isPending || !name.trim()}>new</button>
          </form>
          {add.error && <p className="text-label text-rose-700">{add.error.message}</p>}
        </div>
      )}
    </span>
  );
}

// a lens from nothing (gabardine)

/** "New lens": a name, and where it's heading, which becomes its intro (matelasse). Then its page. */
export function NewLens({ firstCommit }: { firstCommit?: string }) {
  const ctx = usePageContext();
  const client = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [intro, setIntro] = useState("");
  const create = useMutation({
    mutationFn: () => post({ action: "create", name, intro, firstCommit }),
    onSuccess: (r: { slug: string }) => {
      client.invalidateQueries({ queryKey: ["page", ctx.site] });
      client.invalidateQueries({ queryKey: ["settings"] });
      router.navigate({ href: `/s/lenses/${r.slug}/` });
    },
  });
  if (!ctx.local) return null;
  if (!open) return <button type="button" className={button} onClick={() => setOpen(true)}><Icon name="new-lens" className="mr-1" />new lens</button>;
  const cancel = () => {
    if ((!name.trim() && !intro.trim()) || confirm("Throw away this lens?")) setOpen(false);
  };
  return (
    <form
      className="max-w-2xl space-y-2 rounded border border-amber-300 bg-amber-50 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) create.mutate();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && name.trim()) create.mutate();
      }}
    >
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Its name, like “a11y weak spots”"
        className="w-full rounded border border-stone-300 bg-white px-2 py-1"
      />
      <textarea
        value={intro}
        onChange={(e) => setIntro(e.target.value)}
        rows={4}
        placeholder="Where it's heading, in a sentence or two: “here's where I'd like to head today”. Whoever fills it starts here."
        className="w-full rounded border border-stone-300 bg-white p-2 font-mono text-detail"
      />
      {create.error && <p className="text-label text-rose-700">{create.error.message}</p>}
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending || !name.trim()}>Create</button>
        <button type="button" className={button} onClick={cancel}>Cancel</button>
      </div>
    </form>
  );
}

