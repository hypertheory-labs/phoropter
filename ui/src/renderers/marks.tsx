// What a label and a status say before they're read (faille). The colours are tokens.css's
// marks; a label's word is always there, and a status's shape is, so colour is never alone.

const done = "bg-mark-done text-mark-done-ink";
const quiet = "bg-mark-quiet text-mark-quiet-ink";

/** Drawn dashed: something named and not written yet, like a view to take. */
export const notYet = "border border-dashed border-ink-faint text-ink-soft";

const looks: Record<string, string> = {
  Decision: done,
  Chose: done,
  Decline: "border border-ink-faint text-ink-soft",
  Guess: "bg-mark-open text-mark-open-ink",
  Changed: "bg-mark-departed text-mark-departed-ink",
};

/** A label's look, by what kind of thing it names. Anything not in the table is quiet. */
export const kindLook = (kind?: string) => looks[kind ?? ""] ?? quiet;

interface Stripe {
  /** The stripe beside its lines. */
  bar: string;
  /** Its lines, while it's the one looked at. */
  band: string;
  /** Its card's edge. */
  edge: string;
}
const doneStripe: Stripe = { bar: "bg-mark-done-bar", band: "bg-mark-done-bar/25", edge: "border-mark-done-bar" };
const stripes: Record<string, Stripe> = {
  Decision: doneStripe,
  Chose: doneStripe,
  // Broken, as its label is hollow.
  Decline: {
    bar: "bg-[repeating-linear-gradient(var(--mark-quiet-bar)_0_4px,transparent_4px_7px)]",
    band: "bg-mark-quiet-bar/20",
    edge: "border-dashed border-mark-quiet-bar",
  },
  Guess: { bar: "bg-mark-open-bar", band: "bg-mark-open-bar/20", edge: "border-mark-open-bar" },
  Changed: { bar: "bg-mark-departed-bar", band: "bg-mark-departed-bar/25", edge: "border-mark-departed-bar" },
};

/** An entry's stripe beside the code it's about, matching its label. */
export const kindStripe = (kind?: string): Stripe =>
  stripes[kind ?? ""] ?? { bar: "bg-mark-quiet-bar", band: "bg-mark-quiet-bar/20", edge: "border-mark-quiet-bar" };

const gone = { color: "text-mark-gone", shape: <path d="M2 2 8 8M8 2 2 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> };
const statuses: Record<string, { color: string; shape: React.ReactNode }> = {
  found: { color: "text-ink-soft", shape: <circle cx="5" cy="5" r="4" fill="currentColor" /> },
  "no-quote": { color: "text-ink-faint", shape: <circle cx="5" cy="5" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.5" /> },
  "not-found": { color: "text-mark-open-bar", shape: <path d="M5 0 10 5 5 10 0 5Z" fill="currentColor" /> },
  "no-file": gone,
  "no-path": gone,
  "no-entry": gone,
  "no-symbol": gone,
};
const unknown = { color: "text-ink-faint", shape: <path d="M1.5 5H8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> };

/** An anchor's status as a shape: there, there with nothing to search for, drifted, gone, or
 * can't be said. */
export function StatusMark({ status }: { status?: string }) {
  if (!status) return null;
  const { color, shape } = statuses[status] ?? unknown;
  return (
    <svg viewBox="0 0 10 10" role="img" aria-label={status} className={`ml-1 inline-block size-2.5 align-[-0.05em] ${color}`}>
      <title>{status}</title>
      {shape}
    </svg>
  );
}
