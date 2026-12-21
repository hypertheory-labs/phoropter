// A lens's markdown, made into elements for SafeHtml (matelasse): the app reads lenses from
// their files now, so it renders their prose itself. Never innerHTML: SafeHtml's allowlist
// is still what reaches the screen.

import { marked } from "marked";

function wrap(html: string): Element {
  return new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild!;
}

/** Block markdown: its paragraphs, lists and code, inside one element. */
export function md(src: string): Element {
  return wrap(marked.parse(src, { async: false }) as string);
}

/** One line of inline markdown, inside one element. */
export function mdInline(src: string): Element {
  return wrap(marked.parseInline(src, { async: false }) as string);
}
