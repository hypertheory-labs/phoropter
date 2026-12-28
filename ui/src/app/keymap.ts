// The key table (genappe): every rebindable key is a named command with a default, in a scope.
// The handler asks `keyOf(command)`, and the status line's list reads the same table, so what a
// key does and what the line says can't drift. A person's own bindings come from the settings
// file's "keys", checked by the same rules as the defaults; a bad one is dropped, saying why.

export type Scope = "normal" | "leader";

export const commands = {
  "stop.next": { scope: "normal", key: "j", label: "next stop" },
  "stop.prev": { scope: "normal", key: "k", label: "previous stop" },
  "column.left": { scope: "normal", key: "h", label: "the column to the left" },
  "column.right": { scope: "normal", key: "l", label: "the column to the right" },
  "trail.start": { scope: "normal", key: "0", label: "back to the start: the root and the column it opened first" },
  "trail.end": { scope: "normal", key: "$", label: "to the end: the last column" },
  "go": { scope: "normal", key: "Enter", label: "go deeper: open it to the right; with nothing to follow, its code in enhance" },
  "zoom": { scope: "normal", key: "z", label: "enhance: the stop's code in its file" },
  "bring": { scope: "normal", key: "a", label: "bring the stop into the session (or the open lens)" },
  "sort": { scope: "normal", key: "s", label: "sort this list: its next order, each way, then as recorded" },
  "find": { scope: "normal", key: "/", label: "find: filter this list, or open the palette to search everything" },
  "close": { scope: "normal", key: "Backspace", label: "close this column; further back, close everything right of it" },
  "leader": { scope: "normal", key: " ", label: "the leader" },
  "leader.library": { scope: "leader", key: "e", label: "the library" },
  "leader.note": { scope: "leader", key: "n", label: "a note on the current item" },
  "leader.drop": { scope: "leader", key: "x", label: "drop the current item from the lens" },
  "leader.copy": { scope: "leader", key: "y", label: "copy for agent" },
  "leader.cancel": { scope: "leader", key: "c", label: "cancel the open editor" },
  "leader.home": { scope: "leader", key: "h", label: "home" },
  "leader.leave": { scope: "leader", key: "l", label: "leave the session" },
  "leader.refresh": { scope: "leader", key: "r", label: "refresh" },
} as const satisfies Record<string, { scope: Scope; key: string; label: string }>;

export type Command = keyof typeof commands;
export type Keymap = Record<Command, string>;

export const defaults = Object.fromEntries(Object.entries(commands).map(([c, b]) => [c, b.key])) as Keymap;

const named = new Set(["Enter", "Backspace", "Delete", "Home", "End", "PageUp", "PageDown", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "]);

/** Keys no command may take, by scope: they keep their jobs everywhere. */
const reserved: Record<Scope, Set<string>> = {
  // Escape backs out, Tab walks a stop's buttons; 1-3 are home's doors. Shift stays out until
  // the table decides about capitals (tobine declined it).
  normal: new Set(["Escape", "Tab", "Shift", "1", "2", "3"]),
  // which-key numbers a stop's buttons 1-9 after the leader.
  leader: new Set(["Escape", "Tab", "Shift", "1", "2", "3", "4", "5", "6", "7", "8", "9"]),
};

/** What's wrong with a keymap, one line each: empty when nothing is. */
export function problems(keys: Keymap): string[] {
  const out: string[] = [];
  const seen = new Map<string, Command>();
  for (const c of Object.keys(commands) as Command[]) {
    const key = keys[c];
    const scope = commands[c].scope;
    if (!(named.has(key) || (key.length === 1 && key !== " "))) out.push(`${c}: "${key}" isn't a key (one character, or a named key like Enter)`);
    else if (/^[A-Z]$/.test(key)) out.push(`${c}: "${key}" is a capital, and the table takes none: a capital sits beside its own lowercase`);
    else if (reserved[scope].has(key)) out.push(`${c}: "${display(key)}" is kept for its own job`);
    const other = seen.get(`${scope} ${key}`);
    if (other) out.push(`${c}: "${display(key)}" is already ${other}`);
    else seen.set(`${scope} ${key}`, c);
  }
  return out;
}

/** The defaults with a person's own bindings over them, each kept only if the result has no
 * problem; what was dropped, and why. */
export function merge(own: Record<string, string> | undefined): { keys: Keymap; dropped: string[] } {
  const keys = { ...defaults };
  const dropped: string[] = [];
  for (const [c, key] of Object.entries(own ?? {})) {
    if (!(c in commands)) {
      dropped.push(`${c}: there's no such command`);
      continue;
    }
    const tried = { ...keys, [c]: key } as Keymap;
    const wrong = problems(tried).filter((p) => p.startsWith(`${c}:`) || p.includes(`is already ${c}`));
    if (wrong.length) dropped.push(...wrong);
    else keys[c as Command] = key;
  }
  return { keys, dropped };
}

let current: Keymap = { ...defaults };

/** The key a command is bound to now. */
export const keyOf = (c: Command): string => current[c];

/** Whether a key event's key is this command's. */
export const is = (key: string, c: Command): boolean => key === current[c];

export function setKeymap(keys: Keymap) {
  current = keys;
}

/** A key as the status line and which-key show it. */
export function display(key: string): string {
  return key === " " ? "space" : key === "Enter" ? "enter" : key === "Backspace" ? "backspace" : key;
}
