// Where a doc's passages fall in its rendered prose (kasuri), kept apart from the renderer so it
// can be tested without the app.

const flat = (s: string) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Which top-level block of the prose a passage falls in: the block holding its quote, after its
 * heading when it has one, or the heading itself. -1 when it isn't found now. */
export function blockOf(blocks: { tag: string; text: string }[], heading: string | undefined, quote: string | undefined): number {
  let from = 0;
  if (heading) {
    const last = flat(heading.split("›").pop() ?? "");
    const h = blocks.findIndex((b) => /^h[1-6]$/.test(b.tag) && flat(b.text) === last);
    if (h < 0) return -1;
    if (!quote) return h;
    from = h;
  }
  if (!quote) return -1;
  const q = flat(quote);
  for (let i = from; i < blocks.length; i++) if (flat(blocks[i].text).includes(q)) return i;
  return -1;
}
