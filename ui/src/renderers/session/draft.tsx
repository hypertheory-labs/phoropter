// Part of the session (bolting): the draft's outline and its panels.

import { useQuery } from "@tanstack/react-query";
import { pageQuery } from "../../app/api.ts";
import { HyperLink, PageContext } from "../../app/links.tsx";
import { contextFor } from "../../app/PageView.tsx";
import { all, has, type Item, text } from "../../microdata/microdata.ts";
import { lensPath, OutlineRow, smallChip } from "../lenses.tsx";
import { bodyOf, BodyPart, DocWhole } from "../phoropter.tsx";
import { SafeHtml } from "../../app/SafeHtml.tsx";
import { kindLook } from "../marks.tsx";
import { heading } from "./shared.tsx";

// the draft (tussah, raised by organza): its outline in the sheet, each entry answered further in

/** The draft as a whole's panel address: its facts and acts, never its entries (drugget). */
export const draftWholePath = "@draftwhole";

/** A draft entry's panel address: `@draft/<entry id>`. */
export const draftEntryPath = (id: string) => `@draft/${id}`;
export const parseDraftEntry = (path: string) => /^@draft\/(.+)$/.exec(path)?.[1];

export interface DraftLine {
  entry: Item;
  prompts: Item[];
  notes: number;
}

/** The draft's entries, each with the prompts after it and how many notes quote it. */
export function draftLines(draft: Item): { lines: DraftLine[]; wholePrompts: Item[]; wholeNotes: number } {
  const lines: DraftLine[] = [];
  const wholePrompts: Item[] = [];
  let wholeNotes = 0;
  for (const v of bodyOf(draft)) {
    const last = lines[lines.length - 1];
    if (v.name === "entry") lines.push({ entry: v.item, prompts: [], notes: 0 });
    else if (v.name === "prompt") (last ? last.prompts : wholePrompts).push(v.item);
    else if (last) last.notes++;
    else wholeNotes++;
  }
  return { lines, wholePrompts, wholeNotes };
}

export function promptsSaid(prompts: Item[]): string {
  if (!prompts.length) return "";
  const open = prompts.filter((p) => !has(p, "answer")).length;
  return open ? `${open} ${open === 1 ? "prompt" : "prompts"} open` : "answered";
}

/** A prompt let pass on purpose, its fallback standing: the agreement's "**Skipped.**". */
export const fallbackStands = (p: Item) => /^\s*Skipped\./.test(all(p, "answer")[0]?.element.textContent ?? "");

/**
 * What an entry asks of you, marked so it can't be skimmed past, and once you've attended
 * to it, marked so you can see you did: answered, or the fallback left to stand (Jeff).
 */
export const asks = (prompts: Item[]) => {
  if (!prompts.length) return null;
  const open = prompts.filter((p) => !has(p, "answer")).length;
  if (open) {
    return <span className="ml-2 rounded bg-violet-200 px-1.5 py-0.5 text-label font-semibold text-violet-900">? {open === 1 ? "asks you" : `asks you ${open}`}</span>;
  }
  const stood = prompts.every(fallbackStands);
  return <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-label text-emerald-800">✓ {stood ? "fallback stands" : "answered"}</span>;
}

export function DraftOutline({ draft, focus, focusTitle }: { draft: Item; focus?: string; focusTitle: string }) {
  const { lines, wholePrompts, wholeNotes } = draftLines(draft);
  const intro = all(draft, "intro")[0];
  return (
    <div className="space-y-4">
      <p className={heading}>The draft: the agent's proposal, waiting on you</p>
      <ul>
        <OutlineRow to={draftWholePath}>
          <span className="text-heading font-semibold">{text(draft, "title")}</span>
          {(wholePrompts.length > 0 || wholeNotes > 0) && (
            <span className="ml-2 text-label text-ink-faint">
              {[promptsSaid(wholePrompts), wholeNotes ? `${wholeNotes} on the whole` : ""].filter(Boolean).join(" · ")}
            </span>
          )}
        </OutlineRow>
      </ul>
      {intro && <SafeHtml element={intro.element} className="line-clamp-4 text-ink-soft" />}
      <ul className="text-detail">
        {lines.map(({ entry, prompts, notes }) => {
          const kind = text(entry, "kind") ?? "";
          const said = notes ? `${notes} ${notes === 1 ? "note" : "notes"}` : "";
          return (
            <OutlineRow
              key={entry.element.id}
              to={draftEntryPath(entry.element.id)}
              chip={smallChip(kind, kindLook(kind))}
              hint={said}
            >
              {text(entry, "title")}
              {asks(prompts)}
            </OutlineRow>
          );
        })}
      </ul>
      {focus && (
        <div className="border-t border-stone-200 pt-2 text-detail">
          <p className="mb-0.5 text-label font-semibold uppercase tracking-wide text-ink-faint">Answering the session</p>
          <ul>
            <OutlineRow to={lensPath(focus)}>{focusTitle}</OutlineRow>
          </ul>
        </div>
      )}
    </div>
  );
}

/** The draft as a whole, in panel 2: what's done to the whole of it, and what it is. */
export function DraftWholePanel({ site }: { site: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  const page = q.data?.page;
  if (!page?.main || page.kind !== "draft") return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  return (
    <PageContext.Provider value={contextFor(site, "draft/", page, true)}>
      <p className="mb-2 text-label font-semibold uppercase tracking-wide text-ink-faint">The draft as a whole</p>
      <p className="mb-3 font-mono text-label text-ink-faint">drafts/plan.draft.md · its notes, drafts/plan.draft.notes.md</p>
      <DocWhole item={page.main} />
    </PageContext.Provider>
  );
}

/** One entry of the draft, answered: the entry, its prompts and the notes on it, as the draft's page draws them. */
export function DraftEntryPanel({ site, id }: { site: string; id: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  const page = q.data?.page;
  if (!page?.main || page.kind !== "draft") return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  const body = bodyOf(page.main);
  const at = body.findIndex((v) => v.name === "entry" && v.item.element.id === id);
  if (at < 0) return <p className="text-detail text-rose-700">That entry isn't in the draft anymore.</p>;
  const end = body.findIndex((v, i) => i > at && v.name === "entry");
  const part = body.slice(at, end < 0 ? body.length : end);
  // What's asked of you comes first, the entry under it for context (Jeff: "top of entry").
  const asked = part.filter((v) => v.name === "prompt" && !has(v.item, "answer"));
  const rest = part.filter((v) => !asked.includes(v));
  return (
    <PageContext.Provider value={contextFor(site, "draft/", page, true)}>
      <div className="space-y-3">
        <p className="text-label text-ink-faint">
          In the draft, <HyperLink href="/draft/" className="text-sky-800 hover:underline">{text(page.main, "title")}</HyperLink>:
        </p>
        {asked.length > 0 && (
          <section className="-mx-1 space-y-2 rounded-lg border-2 border-violet-400 bg-violet-100/60 p-2">
            <p className="text-label font-semibold uppercase tracking-wide text-violet-900">
              {asked.length === 1 ? "Asked of you" : `${asked.length} asked of you`}
            </p>
            {asked.map((v, i) => <div key={i} className="[&>div>div]:ml-0"><BodyPart v={v} /></div>)}
            <p className="text-label text-violet-900/80">The decision it's about, below.</p>
          </section>
        )}
        {rest.map((v, i) => <BodyPart key={i} v={v} />)}
      </div>
    </PageContext.Provider>
  );
}

/** The draft, raised: its outline, each entry opening further into the sheet. */
export function DraftSheet({ site }: { site: string }) {
  const q = useQuery({ ...pageQuery(site, "draft/"), retry: false });
  const main = q.data && q.data.status < 400 && q.data.page.kind === "draft" ? q.data.page.main : undefined;
  if (q.isPending) return <p className="text-detail text-ink-faint">Reading the draft…</p>;
  if (!main) return <p className="text-detail text-ink-faint">There's no draft now.</p>;
  return <DraftOutline draft={main} focusTitle="" />;
}
