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
