// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): A lens, read from its file: the lens itself, its editor, and which lenses have notes waiting.

import { useLeaveSession } from "../session.tsx";
import { asStop, act, opens, went } from "../../app/stops.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import type { LensRequest, LensSummary } from "../../wire/types.ts";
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
import { ByView } from "./arrange.tsx";
import { LensItem } from "./item.tsx";
import { Add, Answering, AnsweringContext, CodeShown, PlacedNotes, Prose, button, post, primary, useAnswering } from "./notes.tsx";

// a lens, read from its file

export const filters: { id: string; label: string; keep: (r: Resolved) => boolean }[] = [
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
      <header className="space-y-3 rounded" {...asStop}>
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
export function LensEnds({ file, answering }: { file: string; answering: Answering | undefined }) {
  const list = useLensList();
  const client = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState<string | undefined>();
  const isFocus = list.data?.focus === file;
  const asked = list.data?.lenses.find((l) => l.file === file)?.dropAskedBy;
  // The same leaving as the status line's and space l's: it asks first (drabbet).
  const leaveSession = useLeaveSession();
  const setDown = () => leaveSession(file);
  return (
    <span className="flex items-baseline gap-2">
      {isFocus && <button type="button" className={button} onClick={() => setDown().catch((e) => setError(e.message))}><Icon name="set-focus-down" className="mr-1" />leave the session</button>}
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
export function LensEditor({ file, onDone }: { file: string; onDone: () => void }) {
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
        <button type="button" className={button} onClick={cancel} {...act("cancel")}>Cancel</button>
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
