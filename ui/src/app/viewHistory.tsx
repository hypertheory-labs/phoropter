// A view's history (linsey): in enhance, a view's takes as stops, oldest first, and at each
// the view as it was then, with what changed since the stop before. The stops are the earlier
// takes phoropter's page lists, and the take it is now; each one's text is the file at that
// commit, read through `/api/code` and parsed here, since phoropter draws only the view now.

import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { items, text } from "../microdata/microdata.ts";
import { pageQuery, postJson } from "./api.ts";

export interface ViewTake {
  at?: string;
  title: string;
  source: string;
  sentence: string;
  evidence: string[];
}

/** A view's file, as its parts: `at:`, the title, the View paragraph, the top-level bullets. */
export function parseView(md: string): ViewTake {
  const lines = md.split("\n");
  const at = /^at:\s*(\S+)/m.exec(md)?.[1];
  const title = lines.find((l) => l.startsWith("# "))?.slice(2).trim() ?? "";
  const start = lines.findIndex((l) => l.startsWith("**View"));
  let para = "";
  if (start >= 0) {
    const end = lines.findIndex((l, i) => i > start && l.trim() === "");
    para = lines.slice(start, end < 0 ? undefined : end).join(" ");
  }
  const m = /^\*\*View \((.*?)\):\*\*\s*(.*)$/.exec(para);
  const evidence = lines.filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim());
  return { at, title, source: m?.[1] ?? "", sentence: (m?.[2] ?? para).replace(/\s+/g, " ").trim(), evidence };
}

type Piece = { word: string; kind: "same" | "added" | "gone" };

/** The words of `b` against `a`, longest common run kept, the rest added or gone. */
export function wordDiff(a: string, b: string): Piece[] {
  const x = a.split(/(\s+)/).filter((w) => w.trim()), y = b.split(/(\s+)/).filter((w) => w.trim());
  const n = x.length, m = y.length;
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Piece[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) (out.push({ word: y[j], kind: "same" }), i++, j++);
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ word: x[i++], kind: "gone" });
    else out.push({ word: y[j++], kind: "added" });
  }
  while (i < n) out.push({ word: x[i++], kind: "gone" });
  while (j < m) out.push({ word: y[j++], kind: "added" });
  return out;
}

const fmt = (iso?: string) => (iso ? iso.slice(5, 10) : "");

export function ViewHistory({ file, commit, onStop }: { file: string; commit: string; onStop: (sha: string) => void }) {
  const page = useQuery(pageQuery("local", file.replace(/\.md$/, "/")));
  const main = page.data?.page.main;
  // Oldest first: phoropter lists the earlier takes newest first, and the take it is now apart.
  const stops = main
    ? [
      ...items(main, "earlier").map((e) => ({ sha: text(e, "commit") ?? "", date: text(e, "date") ?? "" })).reverse(),
      { sha: text(main, "taken") ?? "", date: text(main, "takenDate") ?? "" },
    ].filter((s) => s.sha)
    : [];
  const texts = useQueries({
    queries: stops.map((s) => ({
      queryKey: ["code", file, s.sha],
      queryFn: async () => (await postJson("/api/code", { path: file, commit: s.sha })).text as string,
      staleTime: Infinity,
    })),
  });
  const subjects = useQuery({
    queryKey: ["commits", stops.map((s) => s.sha)],
    queryFn: async () => (await postJson("/api/commits", { shas: stops.map((s) => s.sha) })).commits as { sha: string; subject: string }[],
    enabled: stops.length > 0,
  });
  const subjectOf = (sha: string) => subjects.data?.find((c) => c.sha.startsWith(sha) || sha.startsWith(c.sha))?.subject ?? "";
  const takes = texts.map((q) => (q.data ? parseView(q.data) : undefined));
  const found = stops.findIndex((s) => commit.startsWith(s.sha) || s.sha.startsWith(commit));
  const at = found < 0 ? stops.length - 1 : found;

  // ← and → step through the takes, as the stops along the top do.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = at + (e.key === "ArrowLeft" ? -1 : 1);
      if (next < 0 || next >= stops.length) return;
      e.preventDefault();
      onStop(stops[next].sha);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  if (page.isPending) return <p className="p-4 text-detail text-ink-faint">Reading the view…</p>;
  if (!main) return <p className="p-4 text-detail text-ink-faint">Couldn't read the view's page.</p>;
  const now = takes[at], before = at > 0 ? takes[at - 1] : undefined;
  const added = now && before ? now.evidence.filter((e) => !before.evidence.includes(e)) : [];
  const gone = now && before ? before.evidence.filter((e) => !now.evidence.includes(e)) : [];
  const kept = now ? now.evidence.filter((e) => !added.includes(e)) : [];
  return (
    <>
      <div className="flex items-stretch gap-1 overflow-x-auto border-b border-stone-800 px-4 py-1.5 text-label">
        <span className="self-center pr-1 text-ink-faint">takes</span>
        {stops.map((s, i) => {
          const t = takes[i], prev = i > 0 ? takes[i - 1] : undefined;
          // A take is a commit where `at:` moved; the others are gardening.
          const isTake = !!t && (!prev || t.at !== prev.at);
          return (
            <button
              key={s.sha}
              type="button"
              title={`${s.sha.slice(0, 7)} · ${s.date}\n${subjectOf(s.sha)}`}
              onClick={() => onStop(s.sha)}
              className={`shrink-0 rounded px-2 py-0.5 text-left ${i === at ? "bg-sky-700 text-white" : "bg-stone-800 text-ink-soft hover:bg-stone-700"} ${
                isTake ? "" : "opacity-70"
              }`}
            >
              <span className="block font-mono">{fmt(s.date)} · {s.sha.slice(0, 7)}</span>
              <span className="block text-label">{isTake ? `take at ${t?.at?.slice(0, 7) ?? "?"}` : t ? "gardening" : "…"}</span>
            </button>
          );
        })}
        <span className="self-center pl-2 text-ink-faint">← → step</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
        {!now ? <p className="text-detail text-ink-faint">Reading that take…</p> : (
          <article className="mx-auto max-w-3xl space-y-5">
            <p className="text-label text-ink-faint">{subjectOf(stops[at].sha)}</p>
            <h2 className="text-title font-semibold">
              {before && before.title !== now.title
                ? <><span className="text-rose-300 line-through decoration-rose-400/70">{before.title}</span> <span className="text-emerald-300">{now.title}</span></>
                : now.title}
            </h2>
            <p className="text-heading leading-relaxed">
              {(before ? wordDiff(before.sentence, now.sentence) : [{ word: now.sentence, kind: "same" as const }]).map((p, i) => (
                <span
                  key={i}
                  className={p.kind === "added" ? "rounded bg-emerald-400/20 text-emerald-200" : p.kind === "gone" ? "text-rose-300/80 line-through" : ""}
                >
                  {p.word}{" "}
                </span>
              ))}
            </p>
            <p className="text-detail text-ink-faint">— {now.source}</p>
            <section className="space-y-1 text-detail">
              <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">
                Evidence: {now.evidence.length}
                {before && ` · ${added.length} added, ${gone.length} gone since the stop before`}
              </p>
              <ul className="space-y-0.5 font-mono text-label">
                {added.map((e) => <li key={`+${e}`} className="text-emerald-300">+ {e}</li>)}
                {gone.map((e) => <li key={`-${e}`} className="text-rose-300/80 line-through">− {e}</li>)}
                {kept.map((e) => <li key={e} className="text-ink-faint">· {e}</li>)}
              </ul>
            </section>
            {!before && <p className="text-label text-ink-faint">The first take: nothing before it to compare.</p>}
          </article>
        )}
      </div>
    </>
  );
}

/** Whether enhance holds a view's history for this file: a view is `snapshots/<topic>.md`. */
export const isViewFile = (file: string) => /^snapshots\/[^/]+\.md$/.test(file);
