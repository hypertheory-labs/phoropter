// A notes file by the annotating agreement (../phoropter/tui/docs/annotating.md),
// ported from the TUI's notes package (dimity). It reads a draft's or plan's markdown
// only for exact text (a prompt's heading, an entry's heading line, a Select's options)
// and positions. What anything means comes from phoropter's page.

export interface Heading {
  /** 1-based. */
  line: number;
  /** The whole line, as written. */
  raw: string;
  /** For a prompt, its keyword; for an entry, its kind. */
  kind: string;
  /** For a prompt, what follows the keyword; for an entry, its title as written. */
  text: string;
  /** For a Select, its options as written. */
  options?: string[];
}

export interface Source {
  text: string;
  prompts: Heading[];
  /** The `## ` lines outside code fences, in order. */
  entries: Heading[];
}

const promptRE = /^#+\s*(Question|Select|Affirm):\s*(.*)$/i;
const entryRE = /^##\s+([^:]+):\s*(.*)$/;

const canonical = (kind: string) => kind[0].toUpperCase() + kind.slice(1).toLowerCase();

/** Text compared the way the page shows it: no backticks or emphasis, spaces collapsed. */
export function plain(s: string): string {
  return s.replace(/[`*_]/g, "").split(/\s+/).filter(Boolean).join(" ");
}

export function parseSource(text: string): Source {
  const src: Source = { text, prompts: [], entries: [] };
  const lines = text.split("\n");
  let fenced = false;
  lines.forEach((line, i) => {
    if (line.startsWith("```")) fenced = !fenced;
    if (fenced) return;
    const p = line.match(promptRE);
    if (p) {
      const heading: Heading = { line: i + 1, raw: line, kind: canonical(p[1]), text: p[2].trim() };
      if (heading.kind === "Select") heading.options = selectOptions(lines, i + 1);
      src.prompts.push(heading);
    } else if (line.startsWith("## ")) {
      const e = line.match(entryRE);
      src.entries.push({ line: i + 1, raw: line, kind: e?.[1].trim() ?? "", text: e?.[2].trim() ?? line.slice(3) });
    }
  });
  return src;
}

/** A Select's options: the first bulleted list in its block. */
function selectOptions(lines: string[], from: number): string[] {
  const options: string[] = [];
  for (let i = from; i < lines.length; i++) {
    const line = lines[i];
    if (/^#/.test(line)) break;
    const m = line.match(/^[-*+]\s+(.*)$/);
    if (m) options.push(m[1].trim());
    else if (options.length && line.trim() !== "") break;
    else if (options.length && line.trim() === "") break;
  }
  return options;
}

export function findPrompt(src: Source, kind: string, text: string): Heading | undefined {
  return src.prompts.find((p) => p.kind.toLowerCase() === kind.toLowerCase() && plain(p.text) === plain(text));
}

/** An entry by the kind and title the page shows. Undefined when none or several match. */
export function findEntry(src: Source, kind: string, title: string): Heading | undefined {
  const found = src.entries.filter((e) => e.kind === kind && plain(e.text) === plain(title));
  return found.length === 1 ? found[0] : undefined;
}

/** Where a quote's first line is in the source, or 0. */
function lineOf(src: Source, quote: string): number {
  const first = quote.split("\n", 1)[0];
  const i = src.text.split("\n").findIndex((l) => l.includes(first));
  return i + 1;
}

export interface Note {
  /** Without the `## `. */
  heading: string;
  /** The lines after the heading. */
  body: string[];
}

export interface NotesFile {
  preamble: string[];
  notes: Note[];
}

export function parseNotes(text: string): NotesFile {
  const f: NotesFile = { preamble: [], notes: [] };
  if (!text.trim()) return f;
  let fenced = false;
  for (const line of text.replace(/\n+$/, "").split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    if (!fenced && line.startsWith("## ")) {
      f.notes.push({ heading: line.slice(3).trim(), body: [] });
    } else if (!f.notes.length) {
      f.preamble.push(line);
    } else {
      f.notes[f.notes.length - 1].body.push(line);
    }
  }
  return f;
}

export function formatNotes(f: NotesFile): string {
  let out = "";
  const pre = f.preamble.join("\n").replace(/\n+$/, "");
  if (pre) out += pre + "\n";
  for (const n of f.notes) {
    const body = n.body.join("\n").replace(/\n+$/, "");
    out += "\n## " + n.heading + "\n";
    if (body) out += body + "\n";
  }
  return out;
}

/** A note's blockquote, without the `> `, or "". */
export function quoteOf(n: Note): string {
  const q: string[] = [];
  for (const l of n.body) {
    if (l.startsWith(">")) q.push(l.replace(/^> ?/, ""));
    else if (l.trim() !== "" || q.length) break;
  }
  return q.join("\n");
}

/** A note's own words: its body after the quote. */
export function commentOf(n: Note): string {
  let i = 0;
  while (i < n.body.length && n.body[i].trim() === "") i++;
  while (i < n.body.length && n.body[i].startsWith(">")) i++;
  return n.body.slice(i).join("\n").trim();
}

/** Where a note belongs: its prompt's line, its quote's line, 0 for the whole document, -1 when unknown. */
function at(n: Note, src: Source): number {
  const m = ("## " + n.heading).match(promptRE);
  if (m) {
    const p = src.prompts.find((p) => p.kind.toLowerCase() === m[1].toLowerCase() && p.text === m[2].trim());
    return p ? p.line : -1;
  }
  const q = quoteOf(n);
  if (!q) return 0;
  const l = lineOf(src, q);
  return l > 0 ? l : -1;
}

/** Places a note in document order, after every note at or before `line`. */
function put(f: NotesFile, n: Note, line: number, src: Source) {
  let idx = 0;
  f.notes.forEach((m, i) => {
    const a = at(m, src);
    if (a >= 0 && a <= line) idx = i + 1;
  });
  f.notes.splice(idx, 0, n);
}

/** Records an answer, replacing any earlier one. */
export function answer(f: NotesFile, src: Source, p: Heading, lines: string[]) {
  const heading = `${p.kind}: ${p.text}`;
  const i = f.notes.findIndex((n) => n.heading.toLowerCase() === heading.toLowerCase());
  if (i >= 0) f.notes.splice(i, 1);
  put(f, { heading, body: lines }, p.line, src);
}

/** Adds a note: on an entry, quoting its heading line; without one, on the whole document. */
export function comment(f: NotesFile, src: Source, entry: Heading | undefined, author: string, text: string) {
  if (!entry) {
    put(f, { heading: `— ${author}`, body: ["", text] }, 0, src);
    return;
  }
  put(f, { heading: `L${entry.line} — ${author}`, body: ["> " + entry.raw, "", text] }, entry.line, src);
}

/** A note quoting lines of the source, headed with where they are (cheesecloth, for lenses). */
export function quoted(
  f: NotesFile,
  src: Source,
  at: { line: number; endLine: number; quote: string[] },
  author: string,
  text: string,
) {
  const where = at.endLine > at.line ? `L${at.line}-${at.endLine}` : `L${at.line}`;
  put(f, { heading: `${where} — ${author}`, body: [...at.quote.map((l) => "> " + l), "", text] }, at.line, src);
}

/** The note with this heading and quote, as the page shows them. Undefined when none or several. */
export function findNote(f: NotesFile, heading: string, quote: string): number | undefined {
  const found = f.notes.flatMap((n, i) => (n.heading === heading.trim() && quoteOf(n) === quote.trim() ? [i] : []));
  return found.length === 1 ? found[0] : undefined;
}

/** Replaces a note's own words, keeping its heading and quote. */
export function editNote(f: NotesFile, i: number, text: string) {
  const n = f.notes[i];
  const q = quoteOf(n);
  n.body = q ? [...q.split("\n").map((l) => "> " + l), "", text] : ["", text];
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The title and `annotates:` line. A draft's names the version of the draft the notes
 * were written against; a landed plan never changes, so its names only the plan.
 */
export async function setAnnotates(f: NotesFile, title: string, name: string, draftText?: string) {
  const line = draftText === undefined
    ? `<!-- annotates: ${name} -->`
    : `<!-- annotates: ${name} sha256:${(await sha256Hex(draftText.replace(/\n$/, ""))).slice(0, 12)} -->`;
  const i = f.preamble.findIndex((l) => l.startsWith("<!-- annotates:"));
  if (i >= 0) {
    f.preamble[i] = line;
    return;
  }
  if (!f.preamble.length) f.preamble = [`# Notes on ${title}`];
  f.preamble.splice(1, 0, line);
}

export type Answer =
  | { kind: "Question"; text: string; note?: string }
  | { kind: "Affirm"; yes: boolean; note?: string }
  | { kind: "Select"; chosen: number[]; note?: string }
  | { kind: "skip"; note?: string };

/** What goes under a restated prompt heading. */
export function answerLines(p: Heading, a: Answer): string[] {
  const out: string[] = [];
  if (a.kind === "skip") out.push("**Skipped.**");
  else if (a.kind === "Question") {
    if (!a.text.trim()) throw new Error("write an answer, or skip it on purpose");
    out.push("**Answer:** " + a.text.trim());
  } else if (a.kind === "Affirm") out.push(a.yes ? "**Answer:** Yes." : "**Answer:** No.");
  else {
    (p.options ?? []).forEach((o, i) => out.push(`- [${a.chosen.includes(i) ? "x" : " "}] ${o}`));
  }
  const note = a.note?.trim();
  if (note) {
    // Directly under a list, markdown would make it the last option's.
    if (a.kind === "Select") out.push("");
    out.push("**Note:** " + note);
  }
  return out;
}
