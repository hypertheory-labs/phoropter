// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): One item of a lens, from the file, its reference resolved through phoropter's links (matelasse).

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
import { AnsweringContext, CodeShown, PlaceActions, PlacedNotes, Write, button } from "./notes.tsx";

// one item of a lens (matelasse: from the file, its reference resolved through phoropter's links)

export function LensItem({ item, resolved, why, alsoUnder, asHead }: {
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
    <div className="space-y-1 border-b border-stone-100 py-2" {...asStop}>
      <div className={asHead ? "hidden" : "flex flex-wrap items-baseline gap-2"}>
        {resolved.kind === "entry" && (
          <>
            {chip(resolved.entryKind, kindLook(resolved.entryKind))}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
            <span className="text-label text-ink-faint">in {resolved.plan}</span>
            {resolved.open && <span className="rounded bg-stone-100 px-1 text-label">open</span>}
          </>
        )}
        {resolved.kind === "plan" && (
          <>
            {chip("Plan", kindLook("Plan"))}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
            <span className="text-label text-ink-faint">{resolved.plan}, whole</span>
          </>
        )}
        {item.isNew && (
          <>
            {chip("View to take", notYet)}
            <code className="text-detail">{item.reference}</code>
          </>
        )}
        {resolved.kind === "view" && (
          <>
            {chip("View", kindLook("View"))}
            <HyperLink href={resolved.href} rel="lens-item" className="font-medium text-sky-800 hover:underline">
              {resolved.title}
            </HyperLink>
          </>
        )}
        {resolved.kind === "code" && (
          <>
            {chip("Code", kindLook("Code"))}
            <code className="text-detail">{resolved.file}</code>
            {head && (
              <a
                className={button}
                href={`${location.pathname}${withZoom(location.searchStr, { file: resolved.file, commit: head })}`}
                onClick={(e) => {
                  e.preventDefault();
                  router.navigate({ href: `${location.pathname}${withZoom(location.searchStr, { file: resolved.file, commit: head })}` });
                }}
                {...act("zoom")}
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
          {alsoUnder && alsoUnder.length > 0 && <span className="ml-1 rounded bg-mark-quiet px-1 text-mark-quiet-ink">also under {alsoUnder.join(", ")}</span>}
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
