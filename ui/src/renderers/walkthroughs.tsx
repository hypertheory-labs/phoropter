// A walkthrough (drill): a view's long form, prose in teaching order with the code it talks about
// drawn in. Each excerpt is a stop: its code as it is now, whether that's as it was when the
// walkthrough was taken, and `l` to its file, `z` to enhance it.

import { asStop } from "../app/stops.ts";
import { HyperLink } from "../app/links.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { all, type Item, items, text, type Value } from "../microdata/microdata.ts";
import { ItemView, register, type RendererProps } from "./registry.tsx";

const driftLook: Record<string, string> = {
  "as taken": "bg-mark-quiet text-mark-quiet-ink",
  changed: "bg-amber-100 text-amber-900",
  gone: "bg-rose-100 text-rose-800",
};

/** An excerpt: what drifted, where it points, and its code now. */
function Excerpt({ item }: { item: Item }) {
  const drift = all(item, "drift")[0];
  const anchor = items(item, "anchor")[0];
  const place = anchor ? all(anchor, "place")[0] : undefined;
  const view = anchor ? items(anchor, "view")[0] : undefined;
  const note = all(item, "note")[0];
  const value = drift?.element.getAttribute("value") ?? "";
  return (
    <section className="my-3 rounded border border-stone-200 bg-stone-50 p-2" {...asStop} id={item.element.getAttribute("id") ?? undefined}>
      <div className="mb-1 flex flex-wrap items-baseline gap-2 text-label">
        {place && place.kind === "value"
          ? <HyperLink href={place.value} className="font-mono text-ink-soft hover:underline">{anchor && text(anchor, "where")}</HyperLink>
          : <code className="font-mono text-ink-soft">{anchor && text(anchor, "where")}</code>}
        {drift && (
          <span className={`rounded px-1.5 ${driftLook[value] ?? "text-ink-faint"}`} title={drift.element.textContent ?? undefined}>{value}</span>
        )}
        {value && value !== "as taken" && <span className="text-ink-faint">{drift?.element.textContent}</span>}
      </div>
      {view && <ItemView name="view" item={view} />}
      {note && <SafeHtml element={note.element} className="mt-1 text-detail text-ink-soft" />}
    </section>
  );
}

function WalkthroughPage({ item }: RendererProps) {
  const serves = all(item, "serves");
  const count = Number(text(item, "excerptCount") ?? 0);
  const asTaken = text(item, "asTaken");
  const changed = Number(text(item, "changed") ?? 0);
  const gone = Number(text(item, "gone") ?? 0);
  // Prose and excerpts, in the file's order.
  const parts: { el: Element; prose?: Value; excerpt?: Item }[] = [
    ...all(item, "prose").map((v) => ({ el: v.element, prose: v })),
    ...items(item, "excerpt").map((e) => ({ el: e.element, excerpt: e })),
  ].sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  return (
    <article className="max-w-4xl space-y-3">
      <header className="space-y-1">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">A walkthrough · {text(item, "title")}</p>
        <h1 className="text-title font-semibold">{text(item, "title")}</h1>
        <p className="flex flex-wrap items-baseline gap-2 text-detail text-ink-faint">
          <span>the long form of</span>
          {serves.map((s, i) =>
            s.kind === "value" && (
              <span key={i} {...asStop}>
                <HyperLink href={s.value} className="text-sky-800 hover:underline">{s.element.textContent}</HyperLink>
              </span>
            )
          )}
          <code className="text-label">{text(item, "file")}</code>
        </p>
        <p className="text-label text-ink-faint">
          {count} excerpts
          {asTaken !== undefined && (changed || gone
            ? <span className="ml-1 rounded bg-amber-100 px-1 text-amber-900">{asTaken} as taken, {changed} changed since, {gone} gone</span>
            : <span>, all as taken at {text(item, "at")?.slice(0, 7)}</span>)}
        </p>
      </header>
      {parts.map((p, i) =>
        p.excerpt
          ? <Excerpt key={i} item={p.excerpt} />
          : p.prose && <SafeHtml key={i} element={p.prose.element} className="reading space-y-2 text-ink" />
      )}
    </article>
  );
}

register("page:walkthrough", { id: "walkthrough", label: "the walkthrough", component: WalkthroughPage });
