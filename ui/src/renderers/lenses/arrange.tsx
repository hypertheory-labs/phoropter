// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): A lens by view (the showboat): the views it works within, views to take, and the bucket.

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
import { LensItem } from "./item.tsx";

// by view (the showboat): the views the lens works within, each with the items it holds;
// views to take, named "(new)", holding the items written after them; then the bucket,
// items no view of the session holds, each with a hint of the views holding it or near
// it; and the views the lens only touches. Placement is strict: a view holds an item when
// its evidence holds the entry, never just because they reach the same file.

export interface Member {
  item: LensItemText;
  why: string[];
}

export interface Group {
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

export interface Touched {
  view: ViewEvidence;
  members: Member[];
}

export interface Arrangement {
  groups: Group[];
  bucket: { item: LensItemText; heldBy: string[]; nearTo: string[] }[];
  touches: Touched[];
}

export const keyOf = (i: LensItemText) => `${i.reference}#${i.nth}`;

export function arrange(lens: LensText, resolved: (r: string) => Resolved, views: ViewEvidence[]): Arrangement {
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

export const groupLabel = { within: "Working within", new: "A view to take" };

/** One line of the bucket's hint: the views that hold an item, or only reach its file. */
export function hint(b: { heldBy: string[]; nearTo: string[] }): string {
  return [
    b.heldBy.length ? `held by ${b.heldBy.join(", ")}` : "",
    b.nearTo.length ? `near ${b.nearTo.join(", ")}` : "",
  ].filter(Boolean).join("; ");
}

export function useArrangement(lens: LensText | undefined, resolved: (r: string) => Resolved) {
  const ctx = usePageContext();
  const { views, pending } = useViews(ctx.site);
  return { arrangement: lens && !pending ? arrange(lens, resolved, views) : undefined, pending };
}

/** The whole lens by view, every item drawn with its note and actions: the lens's own page. */
export function ByView({ lens, resolved }: { lens: LensText; resolved: (r: string) => Resolved }) {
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
          className={`space-y-1 rounded-lg border p-3 ${g.kind === "within" ? "border-stone-300 bg-white" : "border-dashed border-stone-400"}`}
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
          <div className="ml-3 border-l-2 border-stone-200 pl-3">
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

export function TouchedView({ touched, resolved }: { touched: Touched; resolved: (r: string) => Resolved }) {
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

export const titleOf = (item: LensItemText, r: Resolved) =>
  r.kind === "entry" || r.kind === "plan" || r.kind === "view" ? r.title : r.kind === "code" ? r.file : item.reference;
