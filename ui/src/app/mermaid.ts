// Mermaid itself, loaded the first time a page has a diagram: the shared part, then only the type
// that's drawn. A type that isn't here stays its source. It draws to text and touches no page.

import mermaid, { MermaidError } from "@mermaid-js/mermaid-base";

// "base" colours everything through variables, which index.css sets from the tokens.
mermaid.initialize({ securityLevel: "strict", theme: "base" });
const ready = mermaid.registerPlugins([
  { id: "flowchart", loader: () => import("@mermaid-js/diagram-flowchart") },
  { id: "sequence", loader: () => import("@mermaid-js/diagram-sequence") },
  { id: "state", loader: () => import("@mermaid-js/diagram-state") },
  { id: "class", loader: () => import("@mermaid-js/diagram-class") },
  { id: "er", loader: () => import("@mermaid-js/diagram-er") },
]);

export async function draw(id: string, source: string): Promise<{ svg: string; width: number }> {
  await ready;
  try {
    const { svg, width } = await mermaid.render(id, source);
    return { svg, width };
  } catch (e) {
    if (e instanceof MermaidError && e.code === "UNSUPPORTED_DIAGRAM") throw new Error("the workshop doesn't draw this kind of diagram.");
    throw new Error(`mermaid says: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}`);
  }
}
