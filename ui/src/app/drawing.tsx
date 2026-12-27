// Mermaid's drawing, as React elements. Never innerHTML, as SafeHtml's rule has it: mermaid gives
// text, and only these shapes and attributes reach the page. No class, link, or address outside
// the drawing does.

import { createElement, type ReactNode } from "react";

const shapes = new Set([
  "g", "path", "rect", "circle", "ellipse", "line", "polygon", "polyline", "text", "tspan", "title",
  "defs", "marker", "clipPath", "linearGradient", "stop",
]);
const kept = new Set([
  "d", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "dx", "dy", "width", "height", "points",
  "transform", "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
  "stroke-dasharray", "stroke-opacity", "opacity", "filter", "text-anchor", "dominant-baseline", "font-family",
  "font-size", "font-weight", "font-style", "text-decoration", "marker-start", "marker-end", "clip-path", "offset",
  "stop-color", "id", "refX", "refY", "orient", "markerWidth", "markerHeight", "markerUnits", "viewBox",
]);
const elsewhere = /url\(\s*(?!["']?#)|image-set|expression|javascript:/i;
const camel = (name: string) => name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function attributes(el: Element, id: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of Array.from(el.attributes)) {
    if (!kept.has(a.name) || elsewhere.test(a.value)) continue;
    // Only the drawing's own ids, so none can stand in for one of the page's.
    if (a.name === "id" && !a.value.startsWith(id)) continue;
    out[camel(a.name)] = a.value;
  }
  return out;
}

/** A box the diagram's author coloured: its words go dark or light to suit it, in either theme. */
function wordsOn(el: Element): Record<string, string> {
  if (!Array.from(el.children).some((c) => c.localName === "text")) return {};
  const own = Array.from(el.children).map((c) => c.getAttribute("fill") ?? "").find((f) => /^(#[0-9a-f]{3,8}|[a-z]+|rgb\([^()]*\))$/i.test(f) && f !== "none" && f !== "transparent");
  return own ? { fill: `oklch(from ${own} clamp(0.2, (0.65 - l) * 1000, 0.98) 0 0)` } : {};
}

function convert(node: Node, key: number, id: string): ReactNode {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const el = node as Element;
  // A clickable box is drawn as a box: a diagram's links go nowhere.
  const tag = el.localName === "a" ? "g" : el.localName;
  if (!shapes.has(tag)) return null;
  return createElement(tag, { key, ...wordsOn(el), ...attributes(el, id) }, ...Array.from(el.childNodes).map((n, i) => convert(n, i, id)));
}

/** The drawing's own variables, which its colours are made from: `--_mb:var(--mermaid-mainBkg,…)`. */
function variables(style: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const one of style.split(";")) {
    const m = /^\s*(--_\w+)\s*:\s*(.+)$/.exec(one);
    if (m && !elsewhere.test(m[2])) out[m[1]] = m[2];
  }
  return out;
}

/** The `<svg>` mermaid drew under `id`, made safe; its label is the source, for whoever can't see it. */
export function drawing(svg: Element, id: string, label: string): ReactNode {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={svg.getAttribute("viewBox") ?? undefined}
      fontFamily="var(--_ff)"
      fontSize="var(--_fs)"
      style={variables(svg.getAttribute("style") ?? "")}
    >
      {Array.from(svg.childNodes).map((n, i) => convert(n, i, id))}
    </svg>
  );
}
