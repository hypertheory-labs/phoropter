// A doc (kasuri): product, written for readers, grounded from outside by the plans anchored at its
// passages. The prose reads as written; after the block each passage falls in, the passage is a
// stop, with the entries resting on it, and `l` opens the first to the right with its code.

import { asStop } from "../app/stops.ts";
import { HyperLink } from "../app/links.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import { register, renderersFor, type RendererProps } from "./registry.tsx";

const flat = (s: string) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Which top-level block of the prose a passage falls in: the block holding its quote, after its
 * heading when it has one, or the heading itself. -1 when it isn't found now. */
export function blockOf(blocks: { tag: string; text: string }[], heading: string | undefined, quote: string | undefined): number {
  let from = 0;
  if (heading) {
    const last = flat(heading.split("›").pop() ?? "");
    const h = blocks.findIndex((b) => /^h[1-6]$/.test(b.tag) && flat(b.text) === last);
    if (h < 0) return -1;
    if (!quote) return h;
    from = h;
  }
  if (!quote) return -1;
  const q = flat(quote);
  for (let i = from; i < blocks.length; i++) if (flat(blocks[i].text).includes(q)) return i;
  return -1;
}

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

function DocPage({ item, name }: RendererProps) {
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
    <article className="max-w-4xl space-y-3">
      <header className="space-y-1">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">A doc · {text(item, "title")}</p>
        <h1 className="text-title font-semibold">{text(item, "title")}</h1>
        <p className="flex flex-wrap items-baseline gap-2 text-label text-ink-faint">
          <code>{text(item, "file")}</code>
          <span>{passages.length} passages grounded, {restsOn} entries rest on it</span>
        </p>
      </header>
      {blocks.map((b, i) => {
        const box = document.createElement("div");
        box.appendChild(b.cloneNode(true));
        return (
          <div key={i}>
            <SafeHtml element={box} className="reading text-ink" />
            {(at.get(i) ?? []).map((p, j) => <Passage key={j} item={p} />)}
          </div>
        );
      })}
      {lost.length > 0 && (
        <section className="rounded border border-amber-300 bg-amber-50 p-3">
          <p className="text-detail font-medium text-amber-900">Not found in it now: the entries say what these passages claimed.</p>
          {lost.map((p, j) => <Passage key={j} item={p} />)}
        </section>
      )}
    </article>
  );
}

register("page:guide", { id: "doc", label: "the doc, passage by passage", component: DocPage });
