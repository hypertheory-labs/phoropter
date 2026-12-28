// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): Notes beside a lens (shalloon, then cheesecloth), and its prose: what's shared by the lens's parts.

import { useLeaveSession } from "../session.tsx";
import { asStop, act, opens, went } from "../../app/stops.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import type { LensRequest, LensSummary } from "../../wire/types.ts";
import { reading } from "../../app/reader.ts";
import type { LensNote, NotesRequest } from "../../wire/types.ts";
import { dropLensAsk, type LensItemText, type LensText, parseLens, type Place } from "../../wire/lenses.ts";
import { holds, meets, near, useViews, type ViewEvidence } from "../../lens/views.ts";
import { md, mdInline } from "../../lens/markdown.ts";
import { type Resolved, useHeadCommit, useResolution } from "../../lens/resolve.ts";
import { withZoom } from "../../app/zoom.tsx";
import { useSettings } from "../../app/api.ts";
import { HyperLink, PageContext, PanelContext, usePageContext } from "../../app/links.tsx";
import { contextFor, PageBody } from "../../app/PageView.tsx";
import { pageQuery } from "../../app/api.ts";
import { items } from "../../microdata/microdata.ts";
import { AnchorStops, ItemView } from "../registry.tsx";
import { SafeHtml } from "../../app/SafeHtml.tsx";
import { kindLook, notYet } from "../marks.tsx";
import { type Item, text } from "../../microdata/microdata.ts";
import { CopyAction } from "../copy.tsx";
import { insertAt, useEditor, useKeys } from "../../app/keys.tsx";
import { NoteEditor } from "../annotating.tsx";
import { EntryCode } from "../tour.tsx";
import { Icon } from "../../app/Icon.tsx";

/** Whether a lens shows its items' code (bengaline): on, with a switch to read it as a list. */
export const CodeShown = createContext(false);

export const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-label text-ink-soft hover:bg-stone-100";
export const primary = "rounded bg-stone-800 px-2 py-0.5 text-label text-white hover:bg-stone-700 disabled:opacity-50";

export async function post(body: LensRequest) {
  // The reader (aerophane) has no lenses and no focus, and asks the workshop for neither.
  if (reading) {
    if (body.action === "list") return { lenses: [], focus: null, me: "" };
    if (body.action === "focus" && !("file" in body && body.file)) return { file: null };
    throw new Error("The docs' reader writes nothing: lenses are the workshop's.");
  }
  const res = await fetch("/api/lenses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const reply = await res.json();
  if (!res.ok) throw Object.assign(new Error(reply.error ?? `The server answered ${res.status}.`), { reply });
  return reply;
}

// answering a lens (shalloon, then cheesecloth): notes beside the lens, in the annotating
// agreement's form, never written into it. One member leaves them; the other dissolves them.

export type Section = "intro" | "closing";

export interface Answering {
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

export type NoteAction =
  | { action: "lens-note"; place: Place; text: string }
  | { action: "lens-add"; label: string; text: string }
  | { action: "edit"; note: { heading: string; quote: string }; text: string }
  | { action: "delete"; note: { heading: string; quote: string } };

export const AnsweringContext = createContext<Answering | undefined>(undefined);

/** What a drop asks: the other member does it, having read it (cheesecloth). A reason may follow. */
export const dropAsk = "Drop this.";
export const asksToDrop = (comment: string) => comment.startsWith(dropAsk);

export const samePlace = (a: Place, b: Place) =>
  a.kind === "item" && b.kind === "item"
    ? a.reference === b.reference && a.nth === b.nth
    : a.kind === "paragraph" && b.kind === "paragraph" && a.section === b.section && a.index === b.index;

export async function postNote(body: NotesRequest) {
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
export function useAnswering(file: string | undefined): Answering | undefined {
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
export function Write({ label, onSave, onDone, children }: {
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
export function PlacedNotes({ notes }: { notes: LensNote[] }) {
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
export function PlaceActions({ place, noteLabel, onNote, className }: {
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
      <button type="button" className={button} onClick={onNote} {...act("note")}><Icon name="note" className="mr-1" />{noteLabel}</button>
      <button
        type="button"
        className={button}
        disabled={asked}
        title="Leaves a note asking for it to be dropped"
        onClick={() => answering.write({ action: "lens-note", place, text: dropAsk }).catch((e) => setError(e.message))}
        {...act("drop")}
      >
        <Icon name="drop" className="mr-1" />drop
      </button>
      {error && <span className="text-label text-rose-700">{error}</span>}
    </span>
  );
}

/** At the lens's end: the added notes, and the box that adds one, with a label. */
export function Add() {
  const answering = useContext(AnsweringContext);
  const [label, setLabel] = useState("Reply");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (answering?.adding) ref.current?.scrollIntoView({ block: "center" });
  }, [answering?.adding]);
  if (!answering) return null;
  return (
    <div ref={ref} className="space-y-1 py-2" {...asStop}>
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
        : <button type="button" className={button} onClick={() => answering.setAdding(true)} {...act("note")}>add</button>}
    </div>
  );
}

/** A label at a paragraph's start: a few words, an optional (source), a colon (tattersall). */
export const labelled = /^([A-Z][\w'’ ]{0,30}?)(\s*\([^)]*\))?:\s+/;

/** A lens's intro or closing; on the local lens's page, each paragraph a stop (tattersall). */
export function Prose({ blocks, section }: { blocks: string[]; section: Section }) {
  const answering = useContext(AnsweringContext);
  if (!blocks.length) return null;
  if (!answering) return <SafeHtml element={md(blocks.join("\n\n"))} className="reading" />;
  return (
    <div>
      {blocks.map((b, i) => {
        // A block is one paragraph, list or fence: its first element is what's drawn.
        const el = md(b);
        return <Paragraph key={i} element={el.children.length === 1 ? el.firstElementChild! : el} section={section} index={i} />;
      })}
    </div>
  );
}

export function Paragraph({ element, section, index }: { element: Element; section: Section; index: number }) {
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
    <div className="my-2 rounded py-0.5" {...asStop}>
      <div className="flex items-start gap-2">
        <div className="reading min-w-0 flex-1">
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
