// Annotating from the page (dimity): a note on an entry or the whole document, an
// answer to a prompt, and editing or removing a note. The server writes the file; the
// page, read again, shows what was written.

import { act } from "../app/stops.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { NotesRequest } from "../wire/types.ts";
import type { Answer } from "../wire/notes.ts";
import { usePageContext } from "../app/links.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { all, type Item, text } from "../microdata/microdata.ts";
import { register, type RendererProps } from "./registry.tsx";
import { insertAt, useEditor } from "../app/keys.tsx";

type Body = Omit<NotesRequest, "target"> & Record<string, unknown>;

function useNotes() {
  const ctx = usePageContext();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: Body) => {
      if (!ctx.annotate) throw new Error("This page doesn't take notes.");
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, target: ctx.annotate }),
      });
      const reply = await res.json();
      if (!res.ok) throw new Error(reply.error ?? `The server answered ${res.status}.`);
      return reply as { ok?: true; text?: string };
    },
    onSuccess: (_, body) => {
      if (body.action !== "read") client.invalidateQueries({ queryKey: ["page", ctx.site, ctx.path] });
    },
  });
}

const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-label text-ink-soft hover:bg-stone-100";
const primary = "rounded bg-stone-800 px-2 py-0.5 text-label text-white hover:bg-stone-700 disabled:opacity-50";

/**
 * A text box: ctrl+enter saves; esc leaves the box and keeps what's typed (brocade, after
 * dimity's esc-to-cancel). Cancel is the button or `space c`, asking when something's typed.
 */
export function NoteEditor(
  { initial = "", label, onSave, onDone, busy, error, children }: {
    initial?: string;
    label: string;
    onSave: (text: string) => void;
    onDone: () => void;
    busy: boolean;
    error?: string;
    children?: ReactNode;
  },
) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const cancel = () => {
    if (value.trim() === initial.trim() || confirm("Throw away what you've typed?")) onDone();
  };
  useEditor({ insert: (t) => insertAt(ref.current, value, setValue, t), cancel });
  return (
    <div className="w-full space-y-1 rounded border border-amber-300 bg-amber-50 p-2">
      <div className="text-label font-medium text-amber-900">{label}</div>
      {children}
      <textarea
        ref={ref}
        value={value}
        rows={Math.max(3, value.split("\n").length)}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onSave(value);
          } else if (e.key === "Escape") {
            e.preventDefault();
            ref.current?.blur();
          }
        }}
        className="w-full rounded border border-stone-300 bg-white p-2 font-mono text-detail"
        placeholder="Markdown. ctrl+enter saves; esc leaves the box; ctrl+space e finds a reference."
      />
      {error && <p className="text-label text-rose-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className={primary} disabled={busy} onClick={() => onSave(value)}>Save</button>
        <button type="button" className={button} onClick={cancel} {...act("cancel")}>Cancel</button>
      </div>
    </div>
  );
}

/** "note" under an entry, or on the whole document when there's no entry. */
export function NoteAction({ entry }: { entry?: Item }) {
  const ctx = usePageContext();
  const notes = useNotes();
  const [open, setOpen] = useState(false);
  if (!ctx.annotate) return null;
  const kind = entry && text(entry, "kind");
  const title = entry && text(entry, "title");
  // A draft's note is a transaction, dissolved when the agent takes it in (flannel). Landed
  // plans take none: a lens says what matters about them (lisse).
  const what = entry ? `${kind}: ${title}` : "the whole draft";
  if (!open) {
    return (
      <button
        type="button"
        className={button}
        onClick={() => setOpen(true)}
        {...act("note")}
        title={`A note on ${what}`}
      >
        {`+ note${entry ? "" : ` on ${what}`}`}
      </button>
    );
  }
  return (
    <NoteEditor
      label={`Note on ${what}`}
      busy={notes.isPending}
      error={notes.error?.message}
      onDone={() => setOpen(false)}
      onSave={(t) =>
        notes.mutate(
          { action: "comment", text: t, ...(entry ? { entry: { kind: kind ?? "", title: title ?? "" } } : {}) },
          { onSuccess: () => setOpen(false) },
        )}
    />
  );
}

// a prompt, with its answer form

/** What the page says was chosen. Reading `checked` is past the profile: shelf/select-choices.md. */
function chosenOnPage(answerEl: Element | undefined): number[] {
  if (!answerEl) return [];
  return Array.from(answerEl.querySelectorAll("input[type=checkbox]")).flatMap((box, i) =>
    box.hasAttribute("checked") ? [i] : []
  );
}

function Prompt({ item }: RendererProps) {
  const ctx = usePageContext();
  const notes = useNotes();
  const [open, setOpen] = useState(false);
  const kind = text(item, "kind") ?? "";
  const promptText = text(item, "text") ?? "";
  const options = all(item, "option").map((v) => (v.element.textContent ?? "").trim());
  const answerEl = all(item, "answer")[0]?.element;
  const answered = (answerEl?.textContent ?? "").trim();
  // The agreement's "**Skipped.**": considered and passed, the fallback left to stand.
  const fallbackStands = /^Skipped\./.test(answered);

  const [chosen, setChosen] = useState<number[]>(() => chosenOnPage(answerEl));
  const [yes, setYes] = useState<boolean | undefined>(() =>
    kind === "Affirm" && answered ? /^yes/i.test(answered) : undefined
  );
  const send = (a: Answer) =>
    notes.mutate({ action: "answer", prompt: { kind, text: promptText }, answer: a }, {
      onSuccess: () => setOpen(false),
    });

  return (
    <div className="ml-6 space-y-2 rounded-lg border border-violet-200 bg-violet-50 p-3">
      <p className="font-medium">
        <span className="mr-2 rounded bg-violet-200 px-1.5 py-0.5 text-label font-semibold text-violet-900">{kind}</span>
        {all(item, "text")[0] && <SafeHtml element={all(item, "text")[0].element} as="span" />}
      </p>
      {options.length > 0 && !answerEl && (
        <ul className="list-disc pl-6 text-detail">{options.map((o, i) => <li key={i}>{o}</li>)}</ul>
      )}
      {all(item, "fallback")[0] && (
        <div className="text-detail text-ink-soft">
          <span className="font-semibold">If unanswered:</span>{" "}
          <SafeHtml element={all(item, "fallback")[0].element} as="span" />
        </div>
      )}
      {answerEl && fallbackStands
        ? <p className="rounded bg-white p-2 text-detail text-emerald-800">✓ You let the fallback stand.</p>
        : answerEl
        ? (
          <div className="rounded bg-white p-2 text-detail">
            <span className="font-mono text-label text-ink-faint">answer</span>
            <SafeHtml element={answerEl} />
          </div>
        )
        : <p className="text-label text-ink-faint">Not answered yet.</p>}
      {ctx.annotate && !open && (
        <div className="flex gap-2">
          <button type="button" className={button} onClick={() => setOpen(true)}>{answerEl ? "answer again" : "answer"}</button>
          <button type="button" className={button} onClick={() => send({ kind: "skip" })} title="Attended to: the fallback stands, on purpose, not forgotten">
            fallback's good
          </button>
        </div>
      )}
      {ctx.annotate && open && (
        <NoteEditor
          label={`${kind}: ${promptText}${kind === "Question" ? "" : " (the box is an optional note)"}`}
          initial={kind === "Question" ? answered : ""}
          busy={notes.isPending}
          error={notes.error?.message}
          onDone={() => setOpen(false)}
          onSave={(t) => {
            if (kind === "Question") send({ kind: "Question", text: t });
            else if (kind === "Affirm") {
              if (yes === undefined) return notes.reset();
              send({ kind: "Affirm", yes, note: t });
            } else send({ kind: "Select", chosen, note: t });
          }}
        >
          {kind === "Affirm" && (
            <div className="flex gap-3 text-detail">
              {[true, false].map((v) => (
                <label key={String(v)} className="flex items-center gap-1">
                  <input type="radio" checked={yes === v} onChange={() => setYes(v)} /> {v ? "Yes" : "No"}
                </label>
              ))}
            </div>
          )}
          {kind === "Select" && (
            <div className="space-y-0.5 text-detail">
              {options.map((o, i) => (
                <label key={i} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={chosen.includes(i)}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, i] : chosen.filter((c) => c !== i))}
                  />
                  {o}
                </label>
              ))}
            </div>
          )}
        </NoteEditor>
      )}
    </div>
  );
}

register("prompt", { id: "form", label: "with its answer", component: Prompt });

// a note already written

function Annotation({ item }: RendererProps) {
  const ctx = usePageContext();
  const notes = useNotes();
  const [editing, setEditing] = useState<string | undefined>();
  const heading = text(item, "heading") ?? "";
  const quote = text(item, "quote") ?? "";
  const note = { heading, quote };
  const comment = all(item, "comment")[0];
  return (
    <aside className="ml-6 space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-detail">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-label text-amber-800">{heading}</span>
        {ctx.annotate && editing === undefined && (
          <span className="flex gap-1">
            <button
              type="button"
              className={button}
              onClick={() => notes.mutate({ action: "read", note }, { onSuccess: (r) => setEditing(r.text ?? "") })}
            >
              edit
            </button>
            <button
              type="button"
              className={button}
              onClick={() => confirm("Remove this note?") && notes.mutate({ action: "delete", note })}
            >
              remove
            </button>
          </span>
        )}
      </div>
      {quote && <blockquote className="border-l-4 border-amber-300 pl-2 font-mono text-label whitespace-pre-wrap text-ink-soft">{quote}</blockquote>}
      {editing === undefined
        ? comment && <SafeHtml element={comment.element} className="reading" />
        : (
          <NoteEditor
            label={`Editing ${heading}`}
            initial={editing}
            busy={notes.isPending}
            error={notes.error?.message}
            onDone={() => setEditing(undefined)}
            onSave={(t) => notes.mutate({ action: "edit", note, text: t }, { onSuccess: () => setEditing(undefined) })}
          />
        )}
      {editing === undefined && notes.error && <p className="text-label text-rose-700">{notes.error.message}</p>}
    </aside>
  );
}

register("annotation", { id: "note", label: "note", component: Annotation });
