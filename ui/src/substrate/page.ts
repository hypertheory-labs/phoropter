// A phoropter page, read by the profile. Page kind is decided from the main item's
// properties, never the URL or class names.

import { has, type Item, items, propertyNames, readItem, topLevelItems } from "../microdata/microdata.ts";

export type PageKind =
  | "home"
  | "plan"
  | "asBuilt"
  | "draft"
  | "place"
  | "lens"
  | "snapshot"
  | "guide"
  | "list"
  | "document";

/** The property each list's items sit under, as the profile names them. */
export const listProperties = ["plan", "place", "guessStream", "deferralStream", "snapshot", "guide", "lens", "published", "adopted"] as const;

export interface PageLink {
  rel: string[];
  href: string;
  text: string;
}

export interface Page {
  title: string;
  kind: PageKind;
  /** For a list page, the property its items sit under. */
  listOf?: string;
  /** The provenance item in the page's <header>. */
  header?: Item;
  /** The top-level item in <main>: what the page is about. */
  main?: Item;
  /** Any other top-level items (a stale notice, say). */
  others: Item[];
  /** Every rel link outside the main item: the page's own ways out. */
  links: PageLink[];
  doc: Document;
}

export function pageKind(main: Item | undefined, header: Item | undefined): { kind: PageKind; listOf?: string } {
  if (header && has(header, "readAt")) return { kind: "draft" };
  if (!main) return { kind: "document" };
  const p = (name: string) => has(main, name);
  if (p("entry") && p("head")) return { kind: "asBuilt" };
  if (p("entry") && p("name") && p("date")) return { kind: "plan" };
  // A product's page says so by its article's name (guidePage, publishedPage, adoptedPage): a
  // published page with a view facing it carries that view's snapshotView, and is still product.
  if (/^(guide|published|adopted)Page$/.test(main.element.getAttribute("itemprop") ?? "")) return { kind: "guide" };
  if (p("snapshotView")) return { kind: "snapshot" };
  if (p("restsOn") || p("change")) return { kind: "guide" };
  if (p("itemCount") && p("file")) return { kind: "lens" };
  if (p("name") && p("kind") && (p("file") || p("symbol"))) return { kind: "place" };
  if (p("openGuess") || p("list")) return { kind: "home" };
  const listOf = listProperties.find((name) => items(main, name).length > 0 || p(name));
  if (listOf) return { kind: "list", listOf };
  return { kind: "document" };
}

export function readPage(doc: Document): Page {
  const headerEl = doc.querySelector("body > header[itemscope]");
  const header = headerEl ? readItem(headerEl) : undefined;
  const mainEl = doc.querySelector("main");
  const tops = mainEl ? topLevelItems(mainEl) : [];
  // A product's page (a doc, a published thing, a copy) names its item by an itemprop on the
  // article (guidePage, publishedPage, adoptedPage), which makes it no top-level item: read it as
  // the page's (kasuri found docs falling through to a plain document).
  const named = !tops.length ? mainEl?.querySelector(":scope > article[itemscope][itemprop]") : null;
  const main = named ? readItem(named) : tops[0];
  const others = tops.slice(1);
  const { kind, listOf } = pageKind(main, header);

  const links: PageLink[] = [];
  for (const a of Array.from(doc.querySelectorAll("a[rel]"))) {
    if (main && main.element.contains(a)) continue;
    links.push({
      rel: (a.getAttribute("rel") ?? "").split(/\s+/).filter(Boolean),
      href: a.getAttribute("href") ?? "",
      text: (a.textContent ?? "").trim(),
    });
  }

  const h1 = doc.querySelector("main h1");
  const title = (h1?.textContent ?? doc.title ?? "").trim();
  return { title, kind, listOf, header, main, others, links, doc };
}

export function parsePage(html: string, parser: { parseFromString(s: string, t: "text/html"): Document }): Page {
  return readPage(parser.parseFromString(html, "text/html"));
}

export { propertyNames };
