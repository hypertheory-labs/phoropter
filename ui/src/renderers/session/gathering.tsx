// Part of the session (bolting): gathering: its categories, the views' and questions' lists, and a guess.

import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { pageQuery, remoteRoot, sitesQuery } from "../../app/api.ts";
import { asStop } from "../../app/stops.ts";
import { SafeHtml } from "../../app/SafeHtml.tsx";
import { describe, useSort } from "../../app/sorts.ts";
import { HyperLink, PageContext, usePageContext } from "../../app/links.tsx";
import { contextFor } from "../../app/PageView.tsx";
import { type Item, items, readItem, text } from "../../microdata/microdata.ts";
import { resolvePath } from "../../lens/resolve.ts";
import { useViews } from "../../lens/views.ts";
import { OutlineRow, smallChip, post } from "../lenses.tsx";
import { ItemView } from "../registry.tsx";
import { kindLook } from "../marks.tsx";
import { HistoryButton } from "../../app/zoom.tsx";
import { button, primary, heading } from "./shared.tsx";
import { Start, Session } from "./home.tsx";

// faces (grenadine): panel 1 holds the session, the views to tend, or the questions to sort

// Since tammy, views and questions are lists in gathering's first column; their faces only
// redirect there, so an old address still lands.
export type Face = "session" | "views" | "questions" | "draft" | "gathering";

export function faceFrom(search: unknown): Face {
  const f = (search as { face?: unknown } | undefined)?.face;
  return f === "views" || f === "questions" || f === "draft" || f === "gathering" ? f : "session";
}

export const faceTitle: Record<Face, string> = { session: "Session", views: "Views to tend", questions: "Open questions", draft: "The draft", gathering: "Gathering" };

// gathering (tammy): the trail from the record's categories, each opening its list to the right

export const viewsListPath = "@views";
export const questionsListPath = "@questions";
export const lensesListPath = "@lenses";
export const remotesListPath = "@remotes";

export function GatherRoot() {
  // Plans opens in the order kept for it, or the record's, oldest first (chambord).
  const [plansOrder] = useSort("plans");
  const rows: [string, string, string][] = [
    ["docs/", "Docs", "written for readers, each grounded passage by passage, phoropter's own guide first"],
    [viewsListPath, "Views", "what we think now, last taken first, and how far behind each is"],
    ["plans/", "Plans", `every plan, ${describe("plans", plansOrder) ?? "oldest first, as they were added"}`],
    [questionsListPath, "Questions", "the open guesses, by plan"],
    [lensesListPath, "Lenses", "every lens, to read or make the focus"],
    ["files/", "Code", "each file plans point at"],
    [remotesListPath, "Remotes", "other repositories' published sites: adopted from, or bookmarked"],
  ];
  return (
    <div className="space-y-3">
      <h1 className="text-heading font-semibold">What do you want to dig into?</h1>
      <ul className="text-detail">
        {rows.map(([to, label, hint]) => (
          <OutlineRow key={to} to={to} hint={hint}>
            <span className="font-medium">{label}</span>
          </OutlineRow>
        ))}
      </ul>
    </div>
  );
}


/** Every view, last taken first, each with how far behind it is and the plans that moved it. */
export function ViewsFace() {
  const ctx = usePageContext();
  const { views, pending } = useViews(ctx.site);
  const takes = views.map((v) => v.at ?? "").filter(Boolean);
  const dated = useQuery({
    queryKey: ["commits", ...takes],
    queryFn: async (): Promise<{ commits: { sha: string; date: string }[] }> => {
      const res = await fetch("/api/commits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ shas: takes }),
      });
      return res.ok ? res.json() : { commits: [] };
    },
    enabled: takes.length > 0,
  });
  const dateOf = (sha?: string) => (sha && dated.data?.commits.find((c) => c.sha.startsWith(sha))?.date) ?? "";
  const sorted = [...views].sort((a, b) => dateOf(b.at).localeCompare(dateOf(a.at)));
  return (
    <div className="space-y-4">
      <h1 className="text-heading font-semibold">Views to tend</h1>
      <p className="text-detail text-ink-soft">
        What we think now, one facet each, last taken first. Behind means entries landed since the take that touch the view;
        whether we moved on or strayed is the retake's to say.
      </p>
      {pending && <p className="text-detail text-ink-faint">Reading the views…</p>}
      <ul className="text-detail">
        {sorted.map((v) => {
          const plans = [...new Set(v.sinceEntries.map((s) => /^plans\/([^/]+)\//.exec(s)?.[1]).filter(Boolean))];
          return (
            <div key={v.href} className="mb-1">
              <OutlineRow
                to={v.path}
                chip={smallChip("View", kindLook("View"))}
                hint={v.sinceEntries.length ? `${v.sinceEntries.length} since: ${plans.join(", ")}` : "up to date"}
                also={v.file && v.taken ? <HistoryButton file={v.file} taken={v.taken} /> : undefined}
              >
                <span className="font-medium">{v.title}</span>
              </OutlineRow>
              {/* which file it is, so a view named in talk is found by its name (fearnought) */}
              <p className="ml-12 font-mono text-label text-ink-faint">{v.path.replace(/\/$/, ".md")}</p>
              <p className="ml-12 line-clamp-2 text-label text-ink-faint">{v.sentence}</p>
            </div>
          );
        })}
      </ul>
    </div>
  );
}

/** A guess's panel address: `@guess/<its entry's path on the site>`. */
export const guessPath = (path: string) => `@guess/${path}`;
export const parseGuess = (path: string) => /^@guess\/(.+)$/.exec(path)?.[1];

/** The open guesses, under their plans, newest plan first. */
export function QuestionsFace() {
  const ctx = usePageContext();
  // The open guesses are on guesses/ (sharkskin moved them off the home).
  const open = useQuery(pageQuery(ctx.site, "guesses/"));
  const plans = useQuery(pageQuery(ctx.site, "plans/"));
  const dateOf = new Map(
    (plans.data?.page.main ? items(plans.data.page.main, "plan") : []).map((p) => [text(p, "name"), text(p, "date") ?? ""]),
  );
  const guesses = open.data?.page.main ? items(open.data.page.main, "openGuess") : [];
  const byPlan = new Map<string, Item[]>();
  for (const g of guesses) {
    const plan = text(g, "plan") ?? "";
    byPlan.set(plan, [...(byPlan.get(plan) ?? []), g]);
  }
  const order = [...byPlan.keys()].sort((a, b) => (dateOf.get(b) ?? "").localeCompare(dateOf.get(a) ?? "") || b.localeCompare(a));
  return (
    <div className="space-y-4">
      <h1 className="text-heading font-semibold">Open questions</h1>
      <p className="text-detail text-ink-soft">
        Guesses the landed plans left open, under their plans, newest first. One can start a session.
      </p>
      {open.isPending && <p className="text-detail text-ink-faint">Reading…</p>}
      <div className="space-y-3 text-detail">
        {order.map((plan) => (
          <div key={plan}>
            {/* The plan's name is a stop: it opens the plan, and the preview shows it (mungo). */}
            <div {...asStop} className="mb-0.5">
              <HyperLink href={`/plans/${plan}/`} className="text-label font-semibold uppercase tracking-wide text-ink-faint hover:text-ink hover:underline">{plan}</HyperLink>
            </div>
            <ul>
              {byPlan.get(plan)!.map((g, i) => (
                <OutlineRow key={i} to={guessPath(resolvePath("guesses/", text(g, "url") ?? ""))} chip={smallChip("Guess", kindLook("Guess"))}>
                  {text(g, "title")}
                </OutlineRow>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One open guess, as its plan draws it, and "start a session from this". */
export function GuessPanel({ site, path }: { site: string; path: string }) {
  const [page, hash] = path.split("#");
  const q = useQuery(pageQuery(site, page));
  const client = useQueryClient();
  const router = useRouter();
  const [direction, setDirection] = useState("");
  const main = q.data?.page.main;
  const entry = main && hash ? items(main, "entry").find((e) => e.element.id === decodeURIComponent(hash)) : undefined;
  const start = useMutation({
    mutationFn: async () => {
      const title = text(entry!, "title") ?? "a question";
      const created = await post({ action: "create", name: title.length > 60 ? `${title.slice(0, 57)}…` : title, intro: direction });
      await post({ action: "append", lens: { file: created.file }, plan: text(main!, "file"), entry: { kind: "Guess", title } });
      await post({ action: "focus", file: created.file });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["focus"] });
      client.invalidateQueries({ queryKey: ["page", "local"] });
      router.navigate({ href: "/s/" });
    },
  });
  if (!q.data) return <p className="text-detail text-ink-faint">Reading…</p>;
  if (!entry) return <p className="text-detail text-rose-700">That guess isn't on its plan's page anymore.</p>;
  return (
    <div className="space-y-4">
      <PageContext.Provider value={contextFor(site, page, q.data.page, true)}>
        <p className="text-label text-ink-faint">
          In <HyperLink href={`/${page}`} className="text-sky-800 hover:underline">{text(main!, "name") ?? page}</HyperLink>:
        </p>
        <ItemView name="entry" item={entry} />
      </PageContext.Provider>
      <form
        className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/50 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          start.mutate();
        }}
      >
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">Start a session from this</p>
        <textarea
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          rows={3}
          placeholder="Where we'd head from this question, in a sentence or two."
          className="w-full rounded border border-stone-300 bg-white p-2 text-detail"
        />
        {start.error && <p className="text-label text-rose-700">{start.error.message}</p>}
        <button type="submit" className={primary} disabled={start.isPending}>Start the session</button>
        <span className="ml-2 text-label text-ink-faint">a lens holding this guess, made the focus</span>
      </form>
    </div>
  );
}

// remotes (bunting): the sites this record names, read by the browser

interface RemoteSite {
  root: string;
  title?: string;
  adopted: number;
  bookmarked: boolean;
}

/** A site's root, with its trailing slash, so pages under it resolve as on it. */
const asRoot = (url: string) => url.endsWith("/") ? url : `${url}/`;

/** Every site this record names, one row a site: what copies were adopted from (from the local
 * site's `adopted/`, each copy's page telling its site's root), and the settings' bookmarks. */
export function RemotesFace() {
  const sites = useQuery(sitesQuery);
  const adopted = useQuery({ ...pageQuery("local", "adopted/"), retry: false });
  const froms = adopted.data
    ? Array.from(adopted.data.page.doc.querySelectorAll('[itemprop~="adopted"][itemscope]')).map((el) => text(readItem(el), "from")).filter((f): f is string => !!f)
    : [];
  const distinct = [...new Set(froms)];
  const pages = useQueries({ queries: distinct.map((f) => ({ ...pageQuery("remote", f), retry: false })) });

  const byRoot = new Map<string, RemoteSite>();
  const unread: string[] = [];
  const add = (root: string) => byRoot.get(root) ?? byRoot.set(root, { root, adopted: 0, bookmarked: false }).get(root)!;
  froms.forEach((f) => {
    const q = pages[distinct.indexOf(f)];
    const root = q?.data && remoteRoot(q.data);
    if (root) add(root).adopted++;
    else if (q?.isError && !unread.includes(f)) unread.push(f);
  });
  for (const site of sites.data?.sites ?? []) {
    if (site.local) continue;
    const r = add(asRoot(site.url));
    r.bookmarked = true;
    r.title = site.title;
  }
  const reading = sites.isPending || adopted.isPending || pages.some((q) => q.isPending);
  const rows = [...byRoot.values()];
  return (
    <div className="space-y-3">
      <h1 className="text-heading font-semibold">Remotes</h1>
      <p className="text-detail text-ink-soft">
        Other repositories' published sites, read by your browser: each page opens to the right, and its links stay on its site.
      </p>
      {rows.length > 0 && (
        <ul className="text-detail">
          {rows.map((r) => (
            <OutlineRow key={r.root} to={r.root} hint={[r.adopted ? `adopted ${r.adopted}` : "", r.bookmarked ? "bookmarked" : ""].filter(Boolean).join(" · ")}>
              <span className="font-medium">{r.title ?? r.root.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
            </OutlineRow>
          ))}
        </ul>
      )}
      {reading && <p className="text-detail text-ink-faint">Reading…</p>}
      {!reading && rows.length === 0 && (
        <p className="text-detail text-ink-faint">
          No remotes: nothing here is adopted, and the settings have no bookmarks. A bookmark is one line in the settings file's <code>bookmarks</code>.
        </p>
      )}
      {unread.map((f) => (
        <p key={f} className="text-detail text-rose-700">Couldn't read {f}, which a copy here was adopted from. A site is read by the browser, so its host has to allow it.</p>
      ))}
    </div>
  );
}

/** A remote's home (frieze): its README's opening as the page has it, then its published things,
 * views and docs (guides, on a site from before kasuri), each a row that opens to the right. The rest is the site's, a "record ↗" away. */
export function RemoteHome({ page, url }: { page: import("../../substrate/page.ts").Page; url: string }) {
  const readme = page.doc.querySelector("blockquote.readme");
  const from = readme?.nextElementSibling?.matches("p.meta") ? readme.nextElementSibling : null;
  const lists = page.main ? items(page.main, "list") : [];
  const wanted = ["published", "views", "docs", "guides"];
  const rows = wanted.flatMap((title) => {
    const l = lists.find((x) => (text(x, "title") ?? "").toLowerCase() === title);
    const href = l && text(l, "url");
    const count = l?.values.find((v) => v.name === "count")?.element.textContent?.trim();
    return l && href ? [{ title, to: new URL(href, url).href, count }] : [];
  });
  return (
    <div className="space-y-4">
      <h1 className="text-heading font-semibold">{page.title}</h1>
      {readme && <SafeHtml element={readme} className="reading space-y-2 border-l-2 border-ground-line pl-3 text-detail text-ink-soft" />}
      {from && <p className="text-label text-ink-faint">{from.textContent}</p>}
      <ul className="text-detail">
        {rows.map((r) => (
          <OutlineRow key={r.title} to={r.to} hint={r.count ? `${r.count}` : undefined}>
            <span className="font-medium">{r.title}</span>
          </OutlineRow>
        ))}
      </ul>
      {!rows.length && <p className="text-detail text-ink-faint">This site lists no published things, views or docs.</p>}
    </div>
  );
}
