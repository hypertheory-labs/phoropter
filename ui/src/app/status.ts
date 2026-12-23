// Passing messages (tarpaulin): one place for them, the status line's middle, as vim's message
// area is. Anything that wants to say "copied" or the like calls say(); the status line shows the
// latest for a few seconds, then nothing.

type Listener = (text: string | undefined) => void;
const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | undefined;

export const messageSeconds = 5;

export function say(text: string) {
  clearTimeout(timer);
  for (const l of listeners) l(text);
  timer = setTimeout(() => {
    for (const l of listeners) l(undefined);
  }, messageSeconds * 1000);
}

export function onSay(l: Listener): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}

// Where you are on the trail (wincey), shown in the message area when there's no message, with
// the trail's copy, the current column's record, and the way back to the start.
export interface Where {
  text: string;
  copy?: () => Promise<string>;
  record?: string;
  home?: () => void;
}
type WhereListener = (w: Where | undefined) => void;
const whereListeners = new Set<WhereListener>();
let whereNow: Where | undefined;
export function setWhere(w: Where | undefined) {
  whereNow = w;
  for (const l of whereListeners) l(w);
}
export function onWhere(l: WhereListener): () => void {
  whereListeners.add(l);
  l(whereNow);
  return () => void whereListeners.delete(l);
}

// A page from before the server restarted (rateen): the server refuses its token as stale. Once
// seen it stays, since every call will be refused until the page is reloaded.
let staleNow = false;
const staleListeners = new Set<(stale: boolean) => void>();

export function markStale() {
  if (staleNow) return;
  staleNow = true;
  for (const l of staleListeners) l(true);
}

export function onStale(l: (stale: boolean) => void): () => void {
  staleListeners.add(l);
  if (staleNow) l(true);
  return () => void staleListeners.delete(l);
}
