// WHATWG microdata over a parsed document. Knows nothing about phoropter.
// https://html.spec.whatwg.org/multipage/microdata.html

export type Value =
  | { kind: "item"; name: string; item: Item; element: Element }
  | { kind: "value"; name: string; value: string; element: Element };

export interface Item {
  element: Element;
  /** Every property, in document order. A name can appear more than once. */
  values: Value[];
}

const urlValued = new Set(["a", "area", "link"]);
const srcValued = new Set(["audio", "embed", "iframe", "img", "source", "track", "video"]);

/** The value of a property element that isn't an item, as the spec gives it. */
export function propertyValue(el: Element): string {
  const tag = el.localName;
  if (tag === "meta") return el.getAttribute("content") ?? "";
  if (urlValued.has(tag)) return el.getAttribute("href") ?? "";
  if (srcValued.has(tag)) return el.getAttribute("src") ?? "";
  if (tag === "object") return el.getAttribute("data") ?? "";
  if (tag === "data" || tag === "meter") return el.getAttribute("value") ?? "";
  if (tag === "time") return el.getAttribute("datetime") ?? el.textContent ?? "";
  return el.textContent ?? "";
}

function names(el: Element): string[] {
  return (el.getAttribute("itemprop") ?? "").split(/\s+/).filter(Boolean);
}

/** Reads the item whose root is `el` (an element with itemscope). */
export function readItem(el: Element): Item {
  const values: Value[] = [];
  const crawl = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      const props = names(child);
      const scoped = child.hasAttribute("itemscope");
      for (const name of props) {
        values.push(
          scoped
            ? { kind: "item", name, item: readItem(child), element: child }
            : { kind: "value", name, value: propertyValue(child), element: child },
        );
      }
      // An item's own properties are its business; everything else is ours.
      if (!scoped) crawl(child);
    }
  };
  crawl(el);
  return { element: el, values };
}

/** Items that aren't a property of anything, in document order. */
export function topLevelItems(root: ParentNode): Item[] {
  return Array.from(root.querySelectorAll("[itemscope]"))
    .filter((el) => !el.hasAttribute("itemprop"))
    .map(readItem);
}

// Reading helpers.

export function all(item: Item, name: string): Value[] {
  return item.values.filter((v) => v.name === name);
}

export function has(item: Item, name: string): boolean {
  return item.values.some((v) => v.name === name);
}

/** The first value of a property, as text: an item's text content when it's an item. */
export function text(item: Item, name: string): string | undefined {
  const v = item.values.find((v) => v.name === name);
  if (!v) return undefined;
  return v.kind === "value" ? v.value : (v.element.textContent ?? "");
}

export function items(item: Item, name: string): Item[] {
  return item.values.flatMap((v) => (v.name === name && v.kind === "item" ? [v.item] : []));
}

/** Property names, each once, in the order they first appear. */
export function propertyNames(item: Item): string[] {
  return [...new Set(item.values.map((v) => v.name))];
}
