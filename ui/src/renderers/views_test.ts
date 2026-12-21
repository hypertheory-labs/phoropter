import { assertEquals } from "jsr:@std/assert@^1";
import { DOMParser as LinkeDOMParser } from "npm:linkedom@0.18.15";
import { items, text } from "../microdata/microdata.ts";
import { parsePage } from "../substrate/page.ts";
import { codeKind } from "./evidence.ts";

// sacking: a piece of a view's evidence says what it is: how much of a file, or a citation,
// never "code" for everything that isn't a decision.
Deno.test("a view's evidence is named by what it is", () => {
  const html = Deno.readTextFileSync(new URL("../../testdata/phoropter/snapshot-lenses.html", import.meta.url));
  const page = parsePage(html, new LinkeDOMParser() as unknown as DOMParser);
  const evidence = items(page.main!, "evidence");
  const kinds = evidence.map((e) => {
    if (items(e, "cites").length) return "citation";
    const anchor = items(e, "anchor")[0];
    if (!anchor || items(anchor, "target").length || anchor.element.querySelector('[itemprop~="target"]')) return "entry";
    const views = items(anchor, "view");
    const generated = views.find((v) => text(v, "role") === "generated") ?? views[0];
    return codeKind(text(anchor, "where"), generated);
  });
  // ui/src/renderers/lenses.tsx with a quote; internal/workshop/lensesapi.go whole; then a citation.
  assertEquals(kinds.slice(0, 3).map((k) => k.replace(/\d+/g, "n")), ["line n", "file", "citation"]);
  assertEquals(codeKind("plans/x.md › A › B", undefined), "section");
  assertEquals(codeKind("scip-go gomod github.com/x . `pkg`/Fn().", undefined), "symbol");
  assertEquals(codeKind("main.go", undefined), "file");
});
