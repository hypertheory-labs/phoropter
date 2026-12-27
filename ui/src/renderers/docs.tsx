// A doc (kasuri): product, written for readers, grounded from outside by the plans anchored at its
// passages. On the trail the prose reads as written, and after the block each passage falls in the
// passage is a stop, with the entries resting on it; `l` opens the first to the right with its code.
// Read alone, in one pane (mantua), each passage is only a quiet mark in the margin, and `l`
// explores the doc: the same doc on the trail.

import { useContext, useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { act, asStop } from "../app/stops.ts";
import { HyperLink, PanelContext, usePageContext } from "../app/links.tsx";
import { useKeys } from "../app/keys.tsx";
import { keyOf } from "../app/keymap.ts";
import { stackHref } from "./session/panels.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { all, type Item, items, text } from "../microdata/microdata.ts";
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

function DocPage({ item, name }: RendererProps) {
  const inPanel = useContext(PanelContext) !== undefined;
  const ctx = usePageContext();
  const router = useRouter();
  const keys = useKeys();
  const explore = () => router.navigate({ href: stackHref("/s/", ["docs/", ctx.path], "gathering") });
  // `l`, to the right: into the doc with its evidence beside it (mantua).
  useEffect(() => {
    if (inPanel || item.element.getAttribute("itemprop") !== "guidePage") return;
    keys.setOwnKeys((e) => {
      if (e.key !== keyOf("column.right")) return false;
      explore();
      return true;
    });
    return () => keys.setOwnKeys(undefined);
  });
  // Published things and copies are read the same way, with more beside: they keep the plain view.
  if (item.element.getAttribute("itemprop") !== "guidePage") {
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
  return (
    <article className="doc">
      <header className="mb-6 space-y-1">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">A doc</p>
        <h1 className="text-title font-semibold">{text(item, "title")}</h1>
        <p className="flex flex-wrap items-baseline gap-2 text-label text-ink-faint">
          <code>{text(item, "file")}</code>
          <span>{passages.length} passages grounded, {restsOn} entries rest on it</span>
          {!inPanel && (
            <button type="button" {...act("open")} onClick={explore} className="rounded border border-ground-line px-1.5 text-ink-soft hover:bg-ground-strong">
              explore this doc <kbd className="ml-1 text-ink-faint">{keyOf("column.right")}</kbd>
            </button>
          )}
        </p>
      </header>
      {blocks.map((b, i) => {
        const box = document.createElement("div");
        box.appendChild(b.cloneNode(true));
        return (
          <div key={i} className="doc-block">
            <SafeHtml element={box} className="reading text-ink" />
            {inPanel
              ? (at.get(i) ?? []).map((p, j) => <Passage key={j} item={p} />)
              : at.has(i) && <div className="doc-marks">{at.get(i)!.map((p, j) => <QuietMark key={j} item={p} />)}</div>}
          </div>
        );
      })}
      {lost.length > 0 && (
        <section className="rounded border border-amber-300 bg-amber-50 p-3">
          <p className="text-detail font-medium text-amber-900">Not found in it now: the entries say what these passages claimed.</p>
          {lost.map((p, j) => inPanel ? <Passage key={j} item={p} /> : <QuietMark key={j} item={p} />)}
        </section>
      )}
    </article>
  );
}

register("page:guide", { id: "doc", label: "the doc, passage by passage", component: DocPage });
