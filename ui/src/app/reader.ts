// The docs' reader (aerophane): this client on a built site, at s/, reading only. A page phoropter's
// server sends carries the workshop's token; a built site's pages carry none, and then the client calls
// none of the workshop's endpoints and draws only the docs, handing anything else to the record.

// Read here, not from token.ts, which wraps fetch when it loads: tests load these modules with no page.
const meta = (name: string) =>
  typeof document === "undefined" ? undefined : document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content;

/** Whether this is the reader: no token on the page. Tests have no page, and are the workshop. */
export const reading = typeof document !== "undefined" && !meta("phoropter-workshop");

/** The site's root, as a path with no trailing slash: "" for the workshop, always at the origin's root,
 * and for a built site, one up from the reader's folder, which its page names relative to itself
 * ("/<repo>" under GitHub Pages). */
const readerHere = meta("phoropter-reader");
export const prefix = readerHere ? new URL(readerHere, location.href).pathname.replace(/\/s\/$/, "").replace(/\/$/, "") : "";

/** The record pages the reader draws itself: the docs. Anything else is the record's to show. */
export const readerDraws = (path: string) => path === "" || /^(docs|guides|published|adopted|phoropter|guide|about)\//.test(path);
