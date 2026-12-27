// A mermaid block in a page's prose, drawn. The source is the diagram (drill): it's what's shown
// until it's drawn, and what stays, with the reason, when it can't be.

import { type CSSProperties, type ReactNode, useEffect, useId, useState } from "react";
import { drawing } from "./drawing.tsx";

type Drawn = { source: string; picture?: ReactNode; width?: number; problem?: string };

export function Diagram({ source }: { source: string }) {
  const id = `diagram${useId().replace(/\W/g, "")}`;
  const [drawn, setDrawn] = useState<Drawn>();
  useEffect(() => {
    let here = true;
    (async () => {
      try {
        const { draw } = await import("./mermaid.ts");
        const { svg, width } = await draw(id, source);
        const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
        if (root.localName !== "svg") throw new Error("the drawing couldn't be read");
        if (here) setDrawn({ source, picture: drawing(root, id, source), width });
      } catch (e) {
        if (here) setDrawn({ source, problem: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      here = false;
    };
  }, [id, source]);
  const now = drawn?.source === source ? drawn : undefined;
  if (now?.picture) return <div className="diagram" style={{ "--natural": `${now.width}px` } as CSSProperties}>{now.picture}</div>;
  return (
    <>
      <pre><code>{source}</code></pre>
      {now?.problem && <p className="text-label text-ink-soft">Not drawn: {now.problem}</p>}
    </>
  );
}
