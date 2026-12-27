import { assert, assertEquals } from "jsr:@std/assert@^1";
import { DOMParser } from "npm:linkedom@0.18.15";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { drawing } from "./drawing.tsx";
import { draw } from "./mermaid.ts";

const shown = (svg: string, id = "d") =>
  renderToStaticMarkup(drawing(new DOMParser().parseFromString(svg, "image/svg+xml").documentElement as unknown as Element, id, "the source") as ReactElement);

Deno.test("each kind of diagram the workshop draws keeps its words", async () => {
  const cases: [string, string[]][] = [
    ["flowchart LR\n A[one] -->|via| B[two]", ["one", "via", "two"]],
    ["sequenceDiagram\n Ann->>Bob: hello", ["Ann", "Bob", "hello"]],
    ["stateDiagram-v2\n Draft --> Plan: convert", ["Draft", "Plan", "convert"]],
    ["classDiagram\n Plan <|-- AsBuilt", ["Plan", "AsBuilt"]],
    ["erDiagram\n PLAN ||--o{ ENTRY : has", ["PLAN", "ENTRY", "has"]],
  ];
  for (const [source, words] of cases) {
    const html = shown((await draw("d", source)).svg);
    for (const w of words) assert(html.includes(w), `${source.split("\n")[0]}: no ${w}`);
  }
});

Deno.test("nothing that runs, links, or loads from elsewhere gets through", () => {
  const html = shown(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" onload="alert(1)" style="--_mb:red;--_x:url(https://x.example/a);display:none">
    <script>alert(1)</script><style>*{display:none}</style><foreignObject><p>hi</p></foreignObject><image href="https://x.example/i"/>
    <a href="javascript:alert(1)"><rect id="d-box" class="fixed inset-0" onclick="alert(1)" fill="url(https://x.example/b)" stroke="url(#d-line)" width="2"/></a>
    <rect id="root" width="3"/></svg>`);
  for (const no of ["script", "style>", "foreignObject", "image", "href", "onload", "onclick", "x.example", "class", "display", 'id="root"', "alert"]) {
    assert(!html.includes(no), `${no} got through: ${html}`);
  }
  for (const yes of ["--_mb:red", 'id="d-box"', 'stroke="url(#d-line)"', 'width="3"']) assert(html.includes(yes), `lost ${yes}: ${html}`);
});

Deno.test("a diagram that can't be drawn says why in one line", async () => {
  const why = (source: string) => draw("d", source).then(() => "drawn", (e: Error) => e.message);
  assertEquals(await why("gantt\n title x"), "the workshop doesn't draw this kind of diagram.");
  const broken = await why("flowchart LR\n A --> ");
  assert(/^mermaid says: .*line 2/.test(broken) && !broken.includes("\n"), broken);
});

Deno.test("words on a box its author coloured are picked to suit it, unless the author picked those too", async () => {
  const box = async (style: string, a = "A[one]") => shown((await draw("d", `flowchart LR\n ${a}\n style A ${style}`)).svg);
  for (const a of ["A[one]", "A{one}", "A((one))", "A[(one)]"]) assert((await box("fill:#f96", a)).includes("oklch(from #f96"), a);
  assert((await box("fill:#f96,color:#123456")).includes("#123456"));
  assert(!(await box("stroke-width:4px")).includes("oklch(from"));
});
