// The trail (wincey): the panels are columns, the root first, each what the one before it
// opened. A step is one column as what it is: its kind, for the status line and its title, and
// a reference an agent can resolve without the app, for the copy. Entries anchor at places, so
// a trail mostly alternates between them.

import { type Item, items, text } from "../microdata/microdata.ts";

export interface Step {
  /** What the link from the step before means: an entry, a place, or anything else. */
  side: "entry" | "place" | "other";
  /** "File: guide.md", "Decision: The guide says…". */
  label: string;
  /** A reference in `where:` form, worked out when it's copied. */
  reference: () => Promise<string>;
}

type Ask = (body: object) => Promise<string>;

/** The workshop's own reference endpoint: a plan's file and an entry's heading, as written. */
export const askServer: Ask = async (body) => {
  const res = await fetch("/api/reference", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error ?? `The server answered ${res.status}.`);
  return reply.reference as string;
};

/** One column of the trail, from its path and what's been read of its page. */
export function stepOf(
  path: string,
  read: { title?: string; draft?: Item; page?: Item; draftId?: string },
  ask: Ask = askServer,
): Step {
  const [where, hash] = path.split("#");
  const page = where.split("?")[0];
  const title = read.title ?? page;
  const entry = (e: Item | undefined, fallback: string) => ({ kind: (e && text(e, "kind")) || "Entry", title: (e && text(e, "title")) || fallback });
  if (read.draftId) {
    const e = read.draft && items(read.draft, "entry").find((e) => e.element.id === read.draftId);
    const it = entry(e, read.draftId);
    return { side: "entry", label: `${it.kind}: ${it.title}`, reference: () => ask({ kind: "draft", entry: it }) };
  }
  const file = /^files\/(.+?)\/?$/.exec(page)?.[1];
  if (file) return { side: "place", label: `File: ${file}`, reference: () => Promise.resolve(file) };
  const plan = /^plans\/([^/]+)\/(as-built\/)?$/.exec(page);
  if (plan) {
    const id = hash && decodeURIComponent(hash);
    const e = id && read.page ? items(read.page, "entry").find((e) => e.element.id === id) : undefined;
    if (e) {
      const it = entry(e, id!);
      return { side: "entry", label: `${it.kind}: ${it.title}`, reference: () => ask({ kind: "planName", name: plan[1], asBuilt: !!plan[2], entry: it }) };
    }
    return { side: "other", label: plan[2] ? title : `Plan: ${title}`, reference: () => ask({ kind: "planName", name: plan[1], asBuilt: !!plan[2] }) };
  }
  const walkthrough = /^snapshots\/walkthroughs\/(.+?)\/?$/.exec(page)?.[1];
  if (walkthrough) return { side: "other", label: `Walkthrough: ${title}`, reference: () => Promise.resolve(`snapshots/walkthroughs/${walkthrough}.md`) };
  const snapshot = /^snapshots\/(.+?)\/?$/.exec(page)?.[1];
  if (snapshot) return { side: "other", label: `View: ${title}`, reference: () => Promise.resolve(`snapshots/${snapshot}.md`) };
  if (/^symbols\/./.test(page)) return { side: "place", label: `Symbol: ${title}`, reference: () => Promise.resolve(title) };
  return { side: "other", label: title, reference: () => Promise.resolve(title) };
}

/** A reference as inline code: a double-backtick span when it has a backtick, as quotes do. */
export const code = (ref: string) => ref.includes("`") ? `\`\` ${ref} \`\`` : `\`${ref}\``;

/** What joins a step to the one before it. */
function join(before: Step["side"], now: Step["side"]): string {
  if (before === "entry" && now === "place") return "anchors";
  if (before === "place" && now === "entry") return "anchored there:";
  if (before === "entry" && now === "entry") return "leads to";
  return "then";
}

/** The trail in words, root first: a numbered reference per column, what joins each to the one
 * before, and the address that reopens it. */
export async function trailText(root: string, steps: Step[], address = globalThis.location?.href ?? "", rootFile?: string): Promise<string> {
  // The root's file, when it has one: a session's lens, the draft (grisaille).
  const lines = [`A trail through the record, from ${root}${rootFile ? ` (${code(rootFile)})` : ""}:`];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    let ref: string;
    try {
      ref = await s.reference();
    } catch {
      ref = s.label;
    }
    const kind = s.side === "entry" ? `${s.label.split(":")[0]} ` : "";
    const lead = i === 0 ? "" : `${join(steps[i - 1].side, s.side)} `;
    lines.push(`${i + 1}. ${lead}${kind}${code(ref)}`);
  }
  lines.push(`Reopen: ${address}`);
  return lines.join("\n");
}
