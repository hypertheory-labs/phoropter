// Part of the lens (camlet, splitting lenses.tsx as bolting split the session): "+ lens": an entry, or the whole plan, added to a lens.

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
import { Add, button, post, primary } from "./notes.tsx";
import { useLensList } from "./view.tsx";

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
        {...act("lens")}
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
