// Every property, as it is: what an item looks like before anyone writes a component
// for it, so a property the profile adds is visible the day it's served.

import { type Item, propertyNames, type Value } from "../microdata/microdata.ts";
import { HyperLink } from "../app/links.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { ItemView, registerFallback, type RendererProps } from "./registry.tsx";

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const plainTags = new Set(["data", "time", "meta", "code", "span"]);

/** One property value that isn't an item. A link says its rel, unless its label already does. */
export function ValueView({ value, label }: { value: Extract<Value, { kind: "value" }>; label?: string }) {
  const el = value.element;
  const tag = el.localName;
  const rel = el.getAttribute("rel") ?? undefined;
  if ((tag === "a" || tag === "link") && el.hasAttribute("href")) {
    return (
      <HyperLink href={value.value} rel={rel}>
        {(el.textContent ?? "").trim() || value.value}
        {rel && !(label && plain(rel) === plain(label)) && <span className="ml-1 font-mono text-label text-ink-faint">{rel}</span>}
      </HyperLink>
    );
  }
  if (tag === "meta") return <span className="font-mono text-detail">{value.value}</span>;
  if (tag === "data" || tag === "time") {
    return <span title={value.value} className="font-mono text-detail">{(el.textContent ?? "").trim() || value.value}</span>;
  }
  if (el.children.length > 0 && !plainTags.has(tag)) return <SafeHtml element={el} />;
  if (tag === "pre" || tag === "code") return <code className="whitespace-pre-wrap font-mono text-detail">{value.value}</code>;
  return <span>{value.value}</span>;
}

function Generic({ item }: RendererProps) {
  return <GenericItem item={item} />;
}

export function GenericItem({ item, skip = [] }: { item: Item; skip?: string[] }) {
  const names = propertyNames(item).filter((n) => !skip.includes(n));
  return (
    <dl className="grid grid-cols-[minmax(6rem,max-content)_1fr] gap-x-3 gap-y-1 rounded border border-dashed border-stone-300 p-2">
      {names.map((name) => (
        <div key={name} className="contents">
          <dt className="pt-0.5 font-mono text-label text-ink-faint">{name}</dt>
          <dd className="min-w-0 space-y-1">
            {item.values.filter((v) => v.name === name).map((v, i) =>
              v.kind === "item"
                ? <ItemView key={i} name={name} item={v.item} />
                : <div key={i}><ValueView value={v} /></div>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

registerFallback({ id: "generic", label: "every property", component: Generic });
