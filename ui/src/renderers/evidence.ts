import { type Item, items, text } from "../microdata/microdata.ts";

/** What a piece of code evidence is (sacking): how much of a file, not just "code". Read from
 * the anchor as written and the lines its quote was found at, as the record gives them. */
export function codeKind(where: string | undefined, generated: Item | undefined): string {
  const match = generated ? items(generated, "match")[0] : undefined;
  const start = match ? text(match, "startLine") : undefined;
  if (start) {
    const end = text(match!, "endLine");
    return end && end !== start ? `lines ${start}–${end}` : `line ${start}`;
  }
  if (where && where.includes("`") && /^\S+ \S+ /.test(where)) return "symbol";
  if (where?.includes(" › ")) return "section";
  return "file";
}
