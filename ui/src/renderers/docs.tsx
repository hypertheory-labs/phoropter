// A doc (kasuri): product, written for readers, grounded from outside by the plans anchored at its
// passages. On the trail the prose reads as written, and after the block each passage falls in the
// passage is a stop, with the entries resting on it; `l` opens the first to the right with its code.
// Read alone, in one pane (mantua), each passage is only a quiet mark in the margin, and `l`
// explores the doc: the same doc on the trail. Read alone, it's in a frame of its own (lisere): the
// docs in the order docs/index.md gives them down the left, its own headings down the right, the
// doc before and after it at the bottom, all read from the page's docsNav, prev, next and onThisPage.

import { useContext, useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { act, asStop } from "../app/stops.ts";
import { HyperLink, PanelContext, usePageContext } from "../app/links.tsx";
import { useKeys } from "../app/keys.tsx";
import { keyOf } from "../app/keymap.ts";
import { stackHref } from "./session/panels.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { prefix, reading } from "../app/reader.ts";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import type { ReactNode } from "react";
import { register, renderersFor, type RendererProps } from "./registry.tsx";

export { blockOf } from "./passages.ts";
import { blockOf } from "./passages.ts";

function Passage({ item }: { item: Item }) {
  const heading = text(item, "heading");
  const quote = text(item, "quote");
  const entries = all(item, "passageEntry");
  return (
    <aside className="my-2 ml-4 border-l-2 border-ground-line pl-3 text-detail" {...asStop} id={item.element.getAttribute("id") ?? undefined}>
      <p className="text-label text-ink-faint">
        rests on this{quote ? <>: <q className="italic">{quote}</q></> : heading ? <>: {heading}</> : null}
      </p>
      <ul className="space-y-0.5">
        {entries.map((e, i) =>
          e.kind === "value" && (
            <li key={i}>
              <HyperLink href={e.value} className="text-sky-800 hover:underline">{e.element.textContent}</HyperLink>
              <span className="ml-2 text-label text-ink-faint">{e.element.nextElementSibling?.textContent}</span>
            </li>
          )
        )}
      </ul>
    </aside>
  );
}

/** Read alone: how many entries rest on the passage, in the margin, and nothing more. */
function QuietMark({ item }: { item: Item }) {
  const n = all(item, "passageEntry").length;
  const quote = text(item, "quote") ?? text(item, "heading") ?? "";
  return (
    <p className="border-l-2 border-ground-line pl-2 text-label text-ink-faint" title={`${n === 1 ? "An entry rests" : `${n} entries rest`} on “${quote}”. Explore the doc to see them.`}>
      {n === 1 ? "1 entry rests on this" : `${n} entries rest on this`}
    </p>
  );
}

/** The docs, in the index's groups, the page's own marked (lisere). */
function DocsNav({ nav }: { nav: Item }) {
  return (
    <nav className="space-y-4 text-detail" aria-label="the docs">
      {items(nav, "navGroup").map((g, i) => (
        <section key={i} className="space-y-1">
          {text(g, "title") && <h2 className="text-label font-semibold uppercase tracking-wide text-ink-faint">{text(g, "title")}</h2>}
          <ul className="space-y-1">
            {items(g, "navItem").map((d, j) => {
              const url = all(d, "url")[0];
              const here = url?.element.getAttribute("aria-current") === "page";
              return (
                <li key={j}>
                  {url?.kind === "value" && (
                    <HyperLink href={url.value} className={here ? "font-semibold text-ink" : "text-ink-soft hover:text-ink hover:underline"}>
                      {text(d, "title")}
                    </HyperLink>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}

/** The doc's own headings, each scrolling to its block. */
function OnThisPage({ toc }: { toc: Item }) {
  const heads = all(toc, "heading").filter((h) => h.kind === "value");
  if (!heads.length) return null;
  return (
    <nav className="space-y-1 text-detail" aria-label="on this page">
      <h2 className="text-label font-semibold uppercase tracking-wide text-ink-faint">On this page</h2>
      <ul className="space-y-1">
        {heads.map((h, i) => {
          const id = h.kind === "value" ? h.value.replace(/^.*#/, "") : "";
          const sub = h.element.closest("li")?.classList.contains("level-3");
          return (
            <li key={i} className={sub ? "pl-3" : ""}>
              <a
                href={`#${id}`}
                className="text-ink-soft hover:text-ink hover:underline"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {h.element.textContent}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The doc before and after, in the index's order. */
function Pager({ item }: { item: Item }) {
  const prev = all(item, "prev")[0];
  const next = all(item, "next")[0];
  if (!prev && !next) return null;
  return (
    <nav className="mt-12 flex justify-between gap-4 border-t border-ground-line pt-4 text-detail" aria-label="the doc before and after">
      {prev?.kind === "value" ? <HyperLink href={prev.value} className="text-ink-soft hover:text-ink hover:underline">{prev.element.textContent}</HyperLink> : <span />}
      {next?.kind === "value" ? <HyperLink href={next.value} className="text-right text-ink-soft hover:text-ink hover:underline">{next.element.textContent}</HyperLink> : <span />}
    </nav>
  );
}

/** A doc read alone: the whole screen, its own bar, the docs on the left and its headings on the right (lisere). */
function DocFrame({ item, explore, children }: { item: Item; explore?: () => void; children: ReactNode }) {
  const nav = items(item, "docsNav")[0];
  const toc = items(item, "onThisPage")[0];
  const router = useRouter();
  return (
    <div className="doc-frame">
      {/* Everything on the left: the renderer's switch shows in the top right on hover. */}
      <div className="doc-bar flex items-baseline gap-3 border-b border-ground-line px-6 py-2 text-label">
        <a
          href={`${prefix}/s/`}
          onClick={(e) => {
            e.preventDefault();
            router.navigate({ href: "/s/" });
          }}
          className="text-ink-soft hover:text-ink hover:underline"
        >
          ← home
        </a>
        <span className="text-ink-faint">{text(item, "title")}</span>
        {reading && <a href={`${prefix}/`} className="text-ink-soft hover:text-ink hover:underline">the record</a>}
        {explore && (
          <button type="button" {...act("open")} onClick={explore} className="rounded border border-ground-line px-1.5 text-ink-soft hover:bg-ground-strong">
            explore this doc <kbd className="ml-1 text-ink-faint">{keyOf("column.right")}</kbd>
          </button>
        )}
      </div>
      <div className="doc-grid">
        <aside className="doc-side doc-side-nav">{nav && <DocsNav nav={nav} />}</aside>
        <div className="doc-main">
          {children}
          <Pager item={item} />
          {nav && <div className="doc-nav-below">{<DocsNav nav={nav} />}</div>}
        </div>
        <aside className="doc-side doc-side-toc">{toc && <OnThisPage toc={toc} />}</aside>
      </div>
    </div>
  );
}

function DocPage({ item, name }: RendererProps) {
  const inPanel = useContext(PanelContext) !== undefined;
  const ctx = usePageContext();
  const router = useRouter();
  const keys = useKeys();
  const explore = () => router.navigate({ href: stackHref("/s/", ["docs/", ctx.path], "gathering") });
  // The reader (aerophane) has no trail: exploring is the workshop's, and so is `l`.
  const explorable = !reading;
  // A doc, or a published page the index puts among the docs (picot): read the same way.
  const named = item.element.getAttribute("itemprop");
  const isDoc = named === "guidePage" || (named === "publishedPage" && items(item, "docsNav").length > 0);
  // `l`, to the right: into the doc with its evidence beside it (mantua).
  useEffect(() => {
    if (inPanel || !isDoc || !explorable || !items(item, "passage").length) return;
    keys.setOwnKeys((e) => {
      if (e.key !== keyOf("column.right")) return false;
      explore();
      return true;
    });
    return () => keys.setOwnKeys(undefined);
  });
  const framed = !inPanel && items(item, "docsNav").length > 0;
  // Published things and copies the index doesn't put among the docs keep the plain view.
  if (!isDoc) {
    const Plain = renderersFor("page:guide").at(-1)!.component;
    return <Plain item={item} name={name} />;
  }
  const prose = item.element.querySelector(".guide-text");
  const blocks = prose ? Array.from(prose.children) : [];
  const passages = items(item, "passage");
  const at = new Map<number, Item[]>();
  const lost: Item[] = [];
  const shape = blocks.map((b) => ({ tag: b.localName, text: b.textContent ?? "" }));
  for (const p of passages) {
    const i = blockOf(shape, text(p, "heading"), text(p, "quote"));
    if (i < 0) lost.push(p);
    else at.set(i, [...(at.get(i) ?? []), p]);
  }
  const restsOn = all(item, "restsOn").length;
  // One of phoropter's own docs, carried by the binary (damassin): nothing here grounds it.
  const fromPhoropter = text(item, "fromPhoropter");
  const doc = (
    <article className="doc">
      <header className="mb-6 space-y-1">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">{fromPhoropter ? "A doc · from phoropter" : named === "publishedPage" ? "A doc · published" : "A doc"}</p>
        <h1 className="text-title font-semibold">{text(item, "title")}</h1>
        <p className="flex flex-wrap items-baseline gap-2 text-label text-ink-faint">
          {fromPhoropter
            ? <span>phoropter {fromPhoropter}: the same on every site it builds</span>
            : <><code>{text(item, "file")}</code><span>{passages.length} passages grounded, {restsOn} entries rest on it</span></>}
          {!inPanel && !framed && explorable && (
            <button type="button" {...act("open")} onClick={explore} className="rounded border border-ground-line px-1.5 text-ink-soft hover:bg-ground-strong">
              explore this doc <kbd className="ml-1 text-ink-faint">{keyOf("column.right")}</kbd>
            </button>
          )}
        </p>
      </header>
      {blocks.map((b, i) => (
        <DocBlock key={i} block={b}>
          {inPanel
            ? (at.get(i) ?? []).map((p, j) => <Passage key={j} item={p} />)
            : at.has(i) && <div className="doc-marks">{at.get(i)!.map((p, j) => <QuietMark key={j} item={p} />)}</div>}
        </DocBlock>
      ))}
      {lost.length > 0 && (
        <section className="rounded border border-amber-300 bg-amber-50 p-3">
          <p className="text-detail font-medium text-amber-900">Not found in it now: the entries say what these passages claimed.</p>
          {lost.map((p, j) => inPanel ? <Passage key={j} item={p} /> : <QuietMark key={j} item={p} />)}
        </section>
      )}
    </article>
  );
  return framed ? <DocFrame item={item} explore={passages.length && explorable ? explore : undefined}>{doc}</DocFrame> : doc;
}

/** One block of a doc's prose. Its heading's id goes on the box, since prose keeps no attributes,
 * so "on this page" can scroll to it. */
function DocBlock({ block, children }: { block: Element; children?: ReactNode }) {
  const box = document.createElement("div");
  box.appendChild(block.cloneNode(true));
  return (
    <div className="doc-block" id={/^h[23]$/.test(block.localName) ? block.getAttribute("id") ?? undefined : undefined}>
      <SafeHtml element={box} className="reading text-ink" />
      {children}
    </div>
  );
}

register("page:guide", { id: "doc", label: "the doc, passage by passage", component: DocPage });
