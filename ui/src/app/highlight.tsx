// Light syntax highlighting (ninon): comments, strings and keywords, and the rest plain. The
// highlighter gives a tree, which becomes pieces of text by line, so nothing here is markup.

import { memo } from "react";
import { createLowlight } from "lowlight";
import bash from "highlight.js/lib/languages/bash";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

const low = createLowlight({ bash, csharp, css, go, json, markdown, typescript, xml, yaml });

const byExtension: Record<string, string> = {
  go: "go",
  ts: "typescript", tsx: "typescript", mts: "typescript", cts: "typescript",
  js: "typescript", jsx: "typescript", mjs: "typescript", cjs: "typescript",
  cs: "csharp",
  css: "css",
  html: "xml", htm: "xml", xml: "xml", svg: "xml", csproj: "xml", props: "xml", targets: "xml", slnx: "xml",
  json: "json", jsonc: "json",
  yaml: "yaml", yml: "yaml",
  md: "markdown", markdown: "markdown",
  sh: "bash", bash: "bash", zsh: "bash",
};

/** The grammar for a file, by its extension; none means plain, never a guess. */
export const languageOf = (file?: string): string | undefined => byExtension[/\.([^./]+)$/.exec(file ?? "")?.[1].toLowerCase() ?? ""];

/** The grammar for a fenced block, by the word after its fence: a language's name or an extension. */
export const fenced = (word?: string): string | undefined => {
  const w = (word ?? "").toLowerCase();
  return low.registered(w) ? w : byExtension[w];
};

export type Look = "comment" | "string" | "keyword";
export interface Piece {
  text: string;
  look?: Look;
}

// The highlighter's names, down to three. A name that isn't here is plain, even inside a string:
// `${…}` in a template is code again.
const looks: Record<string, Look> = {
  "hljs-comment": "comment",
  "hljs-quote": "comment",
  "hljs-string": "string",
  "hljs-regexp": "string",
  "hljs-code": "string",
  "hljs-keyword": "keyword",
  "hljs-name": "keyword",
  "hljs-selector-tag": "keyword",
  "hljs-section": "keyword",
};
// These sit inside another look and keep it: a @tag in a comment, an escape in a string.
const inherits = new Set(["hljs-doctag", "hljs-char", "hljs-tag"]);

interface TreeNode {
  type: string;
  value?: string;
  properties?: { className?: unknown };
  children?: TreeNode[];
}

/** Past this a file is drawn plain: nobody reads that much of one, and colouring it would stall. */
const tooLong = 300_000;

const kept = new Map<string, Piece[][]>();

/** Code as lines of pieces. Joined, the pieces are exactly the code: only looks are added. */
export const highlight = (code: string, file?: string): Piece[][] => highlightAs(code, languageOf(file));

/** The same, when the language is known by name. */
export function highlightAs(code: string, language?: string): Piece[][] {
  if (!language || code.length > tooLong) return code.split("\n").map((text) => [{ text }]);
  const key = `${language}\n${code}`;
  const had = kept.get(key);
  if (had) return had;
  const lines: Piece[][] = [[]];
  const walk = (node: TreeNode, look?: Look) => {
    if (node.type === "text") {
      (node.value ?? "").split("\n").forEach((text, i) => {
        if (i > 0) lines.push([]);
        if (text) lines[lines.length - 1].push({ text, look });
      });
      return;
    }
    const name = Array.isArray(node.properties?.className) ? String(node.properties.className[0]) : undefined;
    // In JSX the grammar calls every attribute's value a string, `href={to}` too; that one's code.
    const braced = name === "hljs-string" && language === "typescript" && node.children?.[0]?.value?.startsWith("{");
    const next = braced ? undefined : !name || inherits.has(name) ? look : looks[name];
    for (const child of node.children ?? []) walk(child, next);
  };
  walk(low.highlight(language, code) as TreeNode);
  // A page redraws the same few pieces of code as the cursor moves; the oldest go first.
  if (kept.size >= 60) kept.delete(kept.keys().next().value!);
  kept.set(key, lines);
  return lines;
}

/** One line's pieces. Memoized: a file redraws on every hover of its margin, and its text doesn't change. */
export const CodeLine = memo(function CodeLine({ pieces }: { pieces: Piece[] }) {
  return <>{pieces.map((p, i) => p.look ? <span key={i} className={`code-${p.look}`}>{p.text}</span> : p.text)}</>;
});
