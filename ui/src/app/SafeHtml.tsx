// A page's prose, as React elements. Never innerHTML: a public site's markup would run
// in this app's origin, beside the endpoints that write drafts/. Allowed tags keep no
// attributes but a link's href (followed as hypermedia) and a checkbox's checked.

import { createElement, Fragment, type ReactNode } from "react";
import { Diagram } from "./Diagram.tsx";
import { CodeLine, fenced, highlightAs } from "./highlight.tsx";
import { HyperLink } from "./links.tsx";

const allowed = new Set([
  "p", "code", "pre", "strong", "em", "b", "i", "ul", "ol", "li", "blockquote", "br", "hr",
  "mark", "h1", "h2", "h3", "h4", "h5", "h6", "table", "thead", "tbody", "tr", "th", "td",
  "del", "ins", "sup", "sub", "dl", "dt", "dd", "small", "abbr", "kbd", "figure", "figcaption",
]);
const dropped = new Set(["script", "style", "template", "iframe", "object", "embed", "meta", "link", "noscript"]);

/** A code block that names its language, drawn as the code view draws code. */
function Fenced({ code, language }: { code: string; language: string }) {
  const lines = highlightAs(code.replace(/\n$/, ""), language);
  return (
    <pre className="code-view fenced">
      <code>{lines.map((pieces, i) => <Fragment key={i}>{i > 0 && "\n"}<CodeLine pieces={pieces} /></Fragment>)}</code>
    </pre>
  );
}

function convert(node: Node, key: number): ReactNode {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const el = node as Element;
  const tag = el.localName;
  if (dropped.has(tag) || el.hasAttribute("hidden")) return null;
  const only = tag === "pre" && el.children.length === 1 ? el.children[0] : undefined;
  if (only?.localName === "code") {
    const word = /(?:^|\s)language-(\S+)/.exec(only.className)?.[1];
    if (word === "mermaid") return <Diagram key={key} source={only.textContent ?? ""} />;
    if (fenced(word)) return <Fenced key={key} code={only.textContent ?? ""} language={fenced(word)!} />;
  }
  const children = convertChildren(el);
  if (tag === "a") {
    const href = el.getAttribute("href");
    return href ? <HyperLink key={key} href={href} rel={el.getAttribute("rel") ?? undefined}>{children}</HyperLink> : <span key={key}>{children}</span>;
  }
  if (tag === "input" && el.getAttribute("type") === "checkbox") {
    return <input key={key} type="checkbox" disabled checked={el.hasAttribute("checked")} readOnly />;
  }
  if (allowed.has(tag)) return createElement(tag, { key }, ...(children.length ? children : []));
  return children.length ? <span key={key}>{children}</span> : null;
}

function convertChildren(el: Element): ReactNode[] {
  return Array.from(el.childNodes).map(convert).filter((n) => n !== null && n !== "");
}

/** The element's contents (not the element itself), made safe. */
export function SafeHtml({ element, className, as = "div" }: { element: Element; className?: string; as?: "div" | "span" }) {
  return createElement(as, { className: `rich ${className ?? ""}` }, ...convertChildren(element));
}
