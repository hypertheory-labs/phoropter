import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { pageQuery, sitesQuery, useSaveSettings, useSettings } from "./api.ts";
import { type Item, items, text } from "../microdata/microdata.ts";
import type { Target } from "../wire/types.ts";
import type { Page } from "../substrate/page.ts";
import { HyperLink, PageContext, type PageContextValue } from "./links.tsx";
import { SafeHtml } from "./SafeHtml.tsx";
import { ItemView } from "../renderers/registry.tsx";
import { Zoom } from "./zoom.tsx";
import { lensFileAt, LensScreen } from "../renderers/lenses.tsx";
import { LensIndex } from "../renderers/session.tsx";

export function PageView({ site, path }: { site: string; path: string }) {
  const { data: sites } = useQuery(sitesQuery);
  const local = sites?.sites.find((s) => s.id === site)?.local ?? false;
  // A lens's address is the app's own now (matelasse): read from the file, never from phoropter.
  const lensFile = local ? lensFileAt(path) : undefined;
  const { data, error, isPending, isFetching } = useQuery({
    ...pageQuery(site, path),
    enabled: !!sites && !lensFile && !(local && path === "lenses/"),
  });
  const hash = useLocation({ select: (l) => l.hash });

  // Scroll only on arriving at a page, never when it's read again after an answer (grenadine).
  const arrived = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    const here = `${site}/${path}${hash}`;
    if (arrived.current === here) return;
    arrived.current = here;
    if (hash) document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [data, hash, site, path]);

  if (local && path === "lenses/") return <PageContext.Provider value={{ site, path, local }}><LensIndex /></PageContext.Provider>;
  if (lensFile) {
    return (
      <PageContext.Provider value={{ site, path, local }}>
        <LensScreen file={lensFile} />
        <Zoom />
      </PageContext.Provider>
    );
  }
  if (isPending) return <p className="p-6 text-ink-faint">Reading {path || "the home page"}…</p>;
  if (error) {
    const gone = (error as Error & { status?: number }).status;
    if (gone && gone >= 400) return <div className="p-6"><Gone site={site} path={path} status={gone} /></div>;
    return <p className="p-6 text-rose-700">Couldn't read <code>{path}</code>: {String(error.message)}</p>;
  }

  const { page, status } = data;

  // The page's own ways out, minus the ones the shell already offers.
  // One link to each place: the same place is the same way out, whatever its rel and
  // however often the page says it (the header's lenses and a lens page's up, say).
  const where = (href: string) => new URL(href, `http://site.invalid/${path}`).href;
  const ways = page.links
    .filter((l) => !l.rel.includes("profile") || l.rel.length > 1)
    .filter((l, i, all) => all.findIndex((m) => where(m.href) === where(l.href)) === i);

  // The session (matelasse) is the whole screen: the top bar carries the site's links.
  if (local && page.kind === "home" && page.main) {
    return (
      <PageContext.Provider value={contextFor(site, path, page, local)}>
        <div className="px-6">
          <PageBody page={page} />
        </div>
        <Zoom />
      </PageContext.Provider>
    );
  }

  // A doc read alone draws its own frame (lisere): the record's header and links are the record's
  // way around, not a reader's.
  if (page.main && items(page.main, "docsNav").length > 0 && status < 400) {
    return (
      <PageContext.Provider value={contextFor(site, path, page, local)}>
        <PageBody page={page} />
        <Zoom />
      </PageContext.Provider>
    );
  }

  return (
    <PageContext.Provider value={contextFor(site, path, page, local)}>
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2">
          {page.header ? <ItemView name="(header)" item={page.header} /> : <span />}
          <nav className="flex flex-wrap gap-3 text-label">
            {ways.map((l, i) => (
              <HyperLink key={i} href={l.href} rel={l.rel.join(" ")} className="text-sky-700 hover:underline">
                {l.text || l.rel.join(" ")}
              </HyperLink>
            ))}
            <RendererReset page={page} />
            {isFetching && <span className="text-ink-faint">reading…</span>}
          </nav>
        </div>
        {status >= 400 && <Gone site={site} path={path} status={status} />}
        <PageBody page={page} />
      </div>
      <Zoom />
    </PageContext.Provider>
  );
}

/** What a page takes and offers, from the page itself. */
export function contextFor(site: string, path: string, page: Page, local: boolean, search?: string): PageContextValue {
  return {
    site,
    path,
    local,
    search,
    annotate: local ? annotateTarget(page) : undefined,
    collect: local && (page.kind === "plan" || page.kind === "asBuilt") && page.main ? text(page.main, "file") : undefined,
    copy: local ? copyFrom(page) : undefined,
    repository: page.links.find((l) => l.rel.includes("repository"))?.href,
  };
}

/** A page's own item, drawn by its renderer, or its prose when it has none. */
export function PageBody({ page, plain }: { page: Page; plain?: boolean }) {
  // Plain: the prose, not the renderer, as for another site's home, which here is the session.
  if (plain) return <DocumentBody doc={page.doc} />;
  return (
    <>
      {page.main ? <ItemView name={`page:${page.kind}`} item={page.main} /> : <DocumentBody doc={page.doc} />}
      {page.others.map((item, i) => <ItemView key={i} name="(other)" item={item} />)}
    </>
  );
}

/** A page that isn't there, with a way home. A converted draft is the usual one. */
function Gone({ site, path, status }: { site: string; path: string; status: number }) {
  return (
    <div className="space-y-1 rounded border border-rose-300 bg-rose-50 p-3 text-detail text-rose-800">
      <p>
        {path === "draft/"
          ? "There's no draft now: it was converted into a plan, or taken down."
          : `This page isn't there: the site answered ${status}.`}
      </p>
      <p className="flex gap-3">
        <Link to="/s/$" params={{ _splat: "" }} className="underline">home</Link>
        {path === "draft/" && (
          <Link to="/s/$" params={{ _splat: "plans/" }} className="underline">the plans, newest last</Link>
        )}
      </p>
    </div>
  );
}

/** Where notes on a page go: the draft, checked by its hash. A landed plan takes none (lisse). */
function annotateTarget(page: Page): Target | undefined {
  if (page.kind !== "draft") return undefined;
  const sha256 = page.header && text(page.header, "sha256");
  return sha256 ? { kind: "draft", sha256 } : undefined;
}

/** Every name a renderer is chosen by on this page. */
function namesOn(page: Page): Set<string> {
  const names = new Set([`page:${page.kind}`, "(header)", "(other)"]);
  const walk = (item: Item) => {
    for (const v of item.values) {
      if (v.kind === "item") {
        names.add(v.name);
        walk(v.item);
      }
    }
  };
  if (page.main) walk(page.main);
  return names;
}

/** Undoing renderer choices: this page's, or all of them (flannel). */
function RendererReset({ page }: { page: Page }) {
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const chosen = Object.keys(settings?.renderers ?? {});
  if (!settings || chosen.length === 0) return null;
  const here = chosen.filter((n) => namesOn(page).has(n));
  return (
    <select
      aria-label="Reset renderer choices"
      className="rounded border border-stone-300 bg-white px-1 text-label text-ink-faint"
      value=""
      onChange={(e) => {
        const drop = e.target.value === "page" ? here : chosen;
        const renderers = Object.fromEntries(Object.entries(settings.renderers).filter(([n]) => !drop.includes(n)));
        save.mutate({ renderers });
      }}
    >
      <option value="" disabled>renderers: {chosen.length} chosen</option>
      <option value="page" disabled={here.length === 0}>reset this page's ({here.length})</option>
      <option value="all">reset all ({chosen.length})</option>
    </select>
  );
}

function copyFrom(page: Page): PageContextValue["copy"] {
  if (page.kind === "draft") return { kind: "draft" };
  const file = (page.kind === "plan" || page.kind === "asBuilt") && page.main ? text(page.main, "file") : undefined;
  return file ? { kind: "plan", file } : undefined;
}

/** A page with no item, like the guide or the profile: its prose is the content. */
function DocumentBody({ doc }: { doc: Document }) {
  const main = doc.querySelector("main") ?? doc.body;
  return <SafeHtml element={main} className="reading doc" />;
}
