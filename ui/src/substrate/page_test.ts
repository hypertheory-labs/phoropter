import { assertEquals, assert } from "jsr:@std/assert@^1";
import { DOMParser as LinkeDOMParser } from "npm:linkedom@0.18.15";
import { all, items, text } from "../microdata/microdata.ts";
import { parsePage } from "./page.ts";

const root = new URL("../../testdata/", import.meta.url);
const load = (path: string) =>
  parsePage(Deno.readTextFileSync(new URL(path, root)), new LinkeDOMParser() as unknown as DOMParser);

Deno.test("each page's kind comes from its main item's properties", () => {
  const cases: [string, string, string?][] = [
    ["software-center/home.html", "home"],
    ["software-center/plans.html", "list", "plan"],
    ["software-center/plan-worsted.html", "plan"],
    ["software-center/as-built-worsted.html", "asBuilt"],
    ["software-center/files.html", "list", "place"],
    ["software-center/file-guide.html", "place"],
    ["software-center/guesses.html", "list", "guessStream"],
    ["phoropter/plan-pongee.html", "plan"],
    ["phoropter/lenses.html", "list", "lens"],
    ["phoropter/lens-magnets.html", "lens"],
    // ripstop: published and adopted are lists too.
    ["phoropter/published.html", "list", "published"],
    ["phoropter/adopted-help-desk.html", "list", "adopted"],
    ["phoropter-ui/draft.html", "draft"],
  ];
  for (const [path, kind, listOf] of cases) {
    const page = load(path);
    assertEquals([page.kind, page.listOf], [kind, listOf], path);
  }
});

Deno.test("a plan's entries, anchors and views are items", () => {
  const page = load("software-center/plan-worsted.html");
  const main = page.main!;
  assertEquals(text(main, "name"), "worsted");
  assertEquals(text(main, "base"), "bb2625e096406458b35f7480ed524e8a9bce86d9");
  const entries = items(main, "entry");
  assert(entries.length > 5);
  const first = entries[0];
  assertEquals(text(first, "kind"), "Decision");
  assertEquals(text(first, "title"), "Changing a contact is an intent");
  assertEquals(text(first, "source"), "Jeff");
  const views = items(items(first, "anchor")[0], "view");
  assertEquals(views.map((v) => text(v, "role")), ["base", "as-built head", "generated"]);
  assertEquals(text(views[0], "codeStart"), "44");
  // A view's match is its own item; the view's startLine is the section's.
  assertEquals(text(items(views[0], "match")[0], "startLine"), "47");
  assertEquals(text(views[0], "startLine"), "18");
});

Deno.test("the source is a property of the entry, inside its reason", () => {
  const entry = items(load("software-center/plan-worsted.html").main!, "entry")[1];
  assertEquals(text(entry, "kind"), "Decline");
  assertEquals(text(entry, "source"), "Jeff, then Claude");
  assertEquals(all(entry, "reason").length, 1);
});

Deno.test("the header is provenance, and the draft's says it's the working tree", () => {
  const plan = load("software-center/plan-worsted.html");
  assertEquals(text(plan.header!, "repository"), "software-center");
  assertEquals(text(plan.header!, "served"), "local");
  const draft = load("phoropter-ui/draft.html");
  assertEquals(text(draft.header!, "file"), "drafts/plan.draft.md");
  assertEquals(items(draft.main!, "prompt").length, 3);
});

Deno.test("a page's own rels are collected outside its main item", () => {
  const page = load("software-center/plan-worsted.html");
  const rels = page.links.flatMap((l) => l.rel);
  for (const rel of ["help", "lenses", "repository", "collection"]) assert(rels.includes(rel), rel);
  assert(!rels.includes("anchored-at"), "an entry's rels belong to the entry");
});

// kasuri: a product's page names its item with an itemprop on the article, so it's no top-level
// item; the page reads it anyway, and a doc's page is a guide's.
Deno.test("a doc's page item is its named article", () => {
  const html = `<html><body><main><nav><a rel="up" href="../">docs</a></nav><article itemscope itemprop="guidePage"><h1 itemprop="title">Auth</h1><ul><li><a itemprop="restsOn" href="../../plans/a/#x">X</a></li></ul></article></main></body></html>`;
  const page = parsePage(html, new LinkeDOMParser() as never);
  assertEquals(page.kind, "guide");
  assertEquals(page.main && text(page.main, "title"), "Auth");
});

Deno.test("a published page with a view facing it is still product, not a view (lisere found it)", () => {
  const html = `<html><body><main><article itemscope itemprop="publishedPage"><h1 itemprop="title">Working with plans</h1><ul><li><a itemprop="facedBy" href="../../snapshots/using/">Using</a>: <span itemprop="snapshotView">It's ours.</span></li><li itemprop="change" itemscope><data itemprop="commit" value="abc">abc</data></li></ul></article></main></body></html>`;
  const page = parsePage(html, new LinkeDOMParser() as never);
  assertEquals(page.kind, "guide");
});
