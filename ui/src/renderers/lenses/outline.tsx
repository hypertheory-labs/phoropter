// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): The outline (panel 1) and the panels it opens to the right.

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
import { TouchedView, hint, keyOf, titleOf, useArrangement } from "./arrange.tsx";
import { LensItem } from "./item.tsx";
import { Add, AnsweringContext, CodeShown, Paragraph, PlacedNotes, Section, button, labelled, useAnswering } from "./notes.tsx";
import { LensEditor, LensEnds, useLensList, useLensText, useWaiting } from "./view.tsx";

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
  return (
    <li {...asStop}>
      <button
        type="button"
        onClick={() => panel?.open(to)}
        {...act("open")}
        {...opens(to)}
        {...went(panel?.next === to)}
        className={`group flex w-full items-baseline gap-2 rounded px-2 py-0.5 text-left hover:bg-stone-200/60 ${indent ? "pl-6" : ""}`}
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
export function ParagraphRow({ to, block }: { to: string; block: string }) {
  const panel = useContext(PanelContext);
  return (
    <div
      className="group relative -mx-1.5 cursor-pointer rounded px-1.5 py-0.5 hover:bg-stone-200/60"
      onClick={(e) => !(e.target as HTMLElement).closest("a") && panel?.open(to)}
      {...asStop}
    >
      <LabelledBlock block={block} />
      <button
        type="button"
        {...act("open")}
        {...opens(to)}
        {...went(panel?.next === to)}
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

export function itemChip(item: LensItemText, r: Resolved) {
  if (r.kind === "entry") return smallChip(r.entryKind, kindLook(r.entryKind));
  if (r.kind === "plan") return smallChip("Plan", kindLook("Plan"));
  if (r.kind === "code") return smallChip("Code", "bg-stone-800 text-stone-100");
  if (r.kind === "problem" && !item.isNew) return smallChip("?", "bg-rose-100 text-rose-700");
  return undefined;
}

/**
 * A paragraph of a lens's prose with its label as a chip, as the lens's page draws it
 * (tattersall): whole, or in the outline as one line, its source left for the lens's page.
 */
export function LabelledBlock({ block, oneLine }: { block: string; oneLine?: boolean }) {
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
        className={oneLine ? "truncate text-ink-soft" : "reading"}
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
                        chip={smallChip(kind === "within" ? "View" : "to take", kind === "within" ? kindLook("View") : notYet)}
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
export const whyAsk = "Why is this here?";
export function AskWhy({ place }: { place: Place }) {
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
    <section className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/40 p-3" {...asStop}>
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
export function ItemThing({ resolved, item }: { resolved: Resolved; item: LensItemText }) {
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
