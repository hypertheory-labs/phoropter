// Lenses (chiffon): a reader's own subsets of plans in drafts/lenses/<name>.md. The
// append is ported from the TUI's (percale, lawn); editing writes the whole file, refused
// when it changed since it was read.

import { findEntry, parseSource, sha256Hex } from "./notes.ts";

/** A lens's file name for the name someone typed, as the TUI makes it. */
export function lensSlug(name: string): string {
  let out = "";
  let dash = false;
  for (const ch of name.trim().toLowerCase()) {
    if (/[a-z0-9]/.test(ch)) {
      out += ch;
      dash = false;
    } else if (!dash && out.length) {
      out += "-";
      dash = true;
    }
  }
  return out.replace(/-$/, "");
}

/** A reference in a code span: double backticks when it holds one. */
export function span(ref: string): string {
  return ref.includes("`") ? "`` " + ref + " ``" : "`" + ref + "`";
}

/**
 * Puts a new item right after the last item and the indented lines under it, so it
 * never lands below the lens's closing prose (lawn). With no items yet, at the end.
 */
export function insertItem(text: string, item: string): string {
  const lines = text.replace(/\n+$/, "").split("\n");
  let at = -1;
  lines.forEach((l, i) => {
    if (l.startsWith("- ") || l.startsWith("* ")) at = i;
  });
  if (at < 0) {
    if (lines.length && lines[lines.length - 1].trim() !== "") lines.push("");
    return [...lines, item].join("\n") + "\n";
  }
  let end = at + 1;
  for (let i = at + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l !== "" && l[0] !== " " && l[0] !== "\t") break;
    if (l.trim() !== "") end = i + 1;
  }
  return [...lines.slice(0, end), item, ...lines.slice(end)].join("\n") + "\n";
}

/** A new lens: the repository's first commit, so it can travel, and its name as its title. */
export function newLens(name: string, firstCommit?: string): string {
  const head = firstCommit && firstCommit.length >= 7 ? `---\nrepository: ${firstCommit.slice(0, 7)}\n---\n\n` : "";
  return `${head}# ${name.trim()}\n\n`;
}

/**
 * The reference for an entry or a whole plan, with the entry's title as written in the
 * plan's markdown, found from what the page shows.
 */
export function reference(planFile: string, planText: string, entry?: { kind: string; title: string }): string {
  if (!entry) return planFile;
  const heading = findEntry(parseSource(planText), entry.kind, entry.title);
  if (!heading) throw new Error(`Couldn't find one "${entry.kind}: ${entry.title}" heading in ${planFile}.`);
  return `${planFile} › ${heading.text}`;
}

/** Adds a reference to a lens's text; undefined when it's already there. */
export function appendTo(text: string, ref: string): string | undefined {
  if (text.includes(span(ref))) return undefined;
  return insertItem(text, "- " + span(ref));
}

/** An item line's reference as written: its code span's text, or else the line's text. */
export function itemReference(line: string): string | undefined {
  const m = /^[-*] (.*)$/.exec(line);
  if (!m) return undefined;
  const span = /^(`+) ?(.*?) ?\1(?!`)/.exec(m[1]);
  return (span ? span[2] : m[1]).trim();
}

/**
 * Where one item of a lens is (shalloon): its line and the indented lines under it, as
 * [start, end) line numbers, found by its reference as written and which one it is
 * when the same reference appears more than once.
 */
export function itemLines(text: string, reference: string, nth = 0): [number, number] | undefined {
  const lines = text.split("\n");
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    if (itemReference(lines[i]) !== reference.trim()) continue;
    if (seen++ < nth) continue;
    let end = i + 1;
    for (let j = i + 1; j < lines.length; j++) {
      const l = lines[j];
      if (l !== "" && l[0] !== " " && l[0] !== "\t") break;
      if (l.trim() !== "") end = j + 1;
    }
    return [i, end];
  }
  return undefined;
}

// tattersall: the paragraphs of a lens's prose, found by counting.

export type Section = "intro" | "closing";

/**
 * The prose blocks of a lens, in order: runs of lines between blank lines, a fenced block
 * kept whole, in the intro (after the title, before the first item) or the closing
 * (after the items). With no items, all the prose is the intro, as phoropter has it.
 */
export function proseBlocks(text: string): { section: Section; start: number; end: number }[] {
  const lines = text.split("\n");
  let i = 0;
  if (lines[0] === "---") {
    i = lines.indexOf("---", 1) + 1;
    if (i === 0) i = lines.length;
  }
  const out: { section: Section; start: number; end: number }[] = [];
  let section: Section = "intro";
  while (i < lines.length) {
    const l = lines[i];
    if (l.trim() === "") {
      i++;
      continue;
    }
    if (/^#\s/.test(l) && section === "intro" && !out.length) {
      i++;
      continue;
    }
    if (/^[-*] /.test(l)) {
      section = "closing";
      i++;
      while (i < lines.length && (lines[i] === "" || /^[ \t]/.test(lines[i]) || /^[-*] /.test(lines[i]))) {
        // A blank line ends the list only when prose (not an item or its notes) follows.
        if (lines[i] === "") {
          let j = i;
          while (j < lines.length && lines[j] === "") j++;
          if (j >= lines.length || !(/^[ \t]/.test(lines[j]) || /^[-*] /.test(lines[j]))) break;
        }
        i++;
      }
      continue;
    }
    const start = i;
    if (/^(```|~~~)/.test(l)) {
      const fence = l.slice(0, 3);
      i++;
      while (i < lines.length && !lines[i].startsWith(fence)) i++;
      i++;
    } else {
      while (i < lines.length && lines[i].trim() !== "" && !/^[-*] /.test(lines[i])) i++;
    }
    out.push({ section, start, end: Math.min(i, lines.length) });
  }
  return out;
}

/** Letters and digits only, for checking a paragraph starts as the page showed it. */
export function firstWords(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 24);
}

// cheesecloth: where a note on a lens belongs, and what it quotes.

/** An item, by its reference and which one it is, or a paragraph, by its place. */
export type Place =
  | { kind: "item"; reference: string; nth: number }
  | { kind: "paragraph"; section: Section; index: number; starts?: string };

/** Every item and paragraph of a lens, with its lines as [start, end), 0-based. */
export function lensPlaces(text: string): { place: Place; start: number; end: number }[] {
  const out: { place: Place; start: number; end: number }[] = [];
  const seen = new Map<string, number>();
  text.split("\n").forEach((line, i) => {
    const ref = /^[-*] /.test(line) ? itemReference(line) : undefined;
    if (ref === undefined) return;
    const nth = seen.get(ref) ?? 0;
    seen.set(ref, nth + 1);
    const at = itemLines(text, ref, nth);
    if (at && at[0] === i) out.push({ place: { kind: "item", reference: ref, nth }, start: at[0], end: at[1] });
  });
  const counts: Record<Section, number> = { intro: 0, closing: 0 };
  for (const b of proseBlocks(text)) {
    out.push({ place: { kind: "paragraph", section: b.section, index: counts[b.section]++ }, start: b.start, end: b.end });
  }
  return out.sort((a, b) => a.start - b.start);
}

/**
 * What a note on a place quotes, and its first line (1-based): an item's own line, or a
 * paragraph whole, its first and last lines with … between when it's longer than three.
 * Undefined when the place isn't there, or a paragraph doesn't start as the page said.
 */
export function quoteFor(text: string, place: Place): { line: number; endLine: number; quote: string[] } | undefined {
  const lines = text.split("\n");
  if (place.kind === "item") {
    const at = itemLines(text, place.reference, place.nth);
    return at && { line: at[0] + 1, endLine: at[0] + 1, quote: [lines[at[0]]] };
  }
  const b = proseBlocks(text).filter((b) => b.section === place.section)[place.index];
  if (!b) return undefined;
  const body = lines.slice(b.start, b.end);
  if (place.starts !== undefined) {
    const said = firstWords(place.starts);
    if (!said || !firstWords(body.join(" ")).startsWith(said)) return undefined;
  }
  return { line: b.start + 1, endLine: b.end, quote: body.length > 3 ? [body[0], "…", body[body.length - 1]] : body };
}

/** Which place a note's quote is at: by its heading's line when that still holds it, else by its first line. */
export function placeOf(text: string, quote: string, headingLine?: number): Place | undefined {
  const first = quote.split("\n", 1)[0];
  if (!first) return undefined;
  const lines = text.split("\n");
  let i = headingLine && lines[headingLine - 1] === first ? headingLine - 1 : lines.indexOf(first);
  if (i < 0) i = lines.findIndex((l) => l.includes(first));
  if (i < 0) return undefined;
  return lensPlaces(text).find((p) => p.start <= i && i < p.end)?.place;
}

export { sha256Hex };

/** A whole-lens note asking for it to be dropped, carried out between sessions (fustian). */
export const dropLensAsk = "Drop this lens.";

// matelasse: the app reads its lenses itself. A lens, parsed: what phoropter's lens page
// used to give, from the file.

export interface LensItemText {
  /** The reference as written, and which one of it this is, as a note's place counts. */
  reference: string;
  nth: number;
  /** Its line, 1-based. */
  line: number;
  /** The indented lines under it, dedented: markdown. */
  note: string;
  /** Marked "(new)" after its reference: a view not taken yet, as phoropter says of a file the work will make. */
  isNew: boolean;
}

export interface LensText {
  title: string;
  repository?: string;
  /** Each paragraph's markdown, in order: the same blocks a note's place counts. */
  intro: string[];
  items: LensItemText[];
  closing: string[];
}

function dedent(lines: string[]): string {
  const indents = lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length);
  const cut = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(cut)).join("\n").trim();
}

export function parseLens(text: string): LensText {
  const lines = text.split("\n");
  let repository: string | undefined;
  if (lines[0] === "---") {
    const end = lines.indexOf("---", 1);
    for (const l of lines.slice(1, end < 0 ? lines.length : end)) {
      const m = /^repository:\s*(\S+)/.exec(l);
      if (m) repository = m[1];
    }
  }
  const title = (lines.find((l) => /^#\s/.test(l)) ?? "").replace(/^#\s+/, "").trim();
  const items: LensItemText[] = [];
  for (const p of lensPlaces(text)) {
    if (p.place.kind !== "item") continue;
    items.push({
      reference: p.place.reference,
      nth: p.place.nth,
      line: p.start + 1,
      note: dedent(lines.slice(p.start + 1, p.end)),
      isNew: /^[-*] (`+).*?\1\s*\(new\)/.test(lines[p.start]),
    });
  }
  const intro: string[] = [];
  const closing: string[] = [];
  for (const b of proseBlocks(text)) (b.section === "intro" ? intro : closing).push(lines.slice(b.start, b.end).join("\n"));
  return { title, repository, intro, items, closing };
}
