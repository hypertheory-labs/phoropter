// Stops and acts (drabbet): what j/k land on, and which button a key presses. Both are attributes
// in the page, read by keys.tsx, but written only through here, so an act's name is checked.

/** The acts a bare key or enter presses on the current stop. */
export type KeyAction = "open" | "zoom" | "note" | "drop" | "copy" | "lens" | "cancel";

/** Spread on an element to make it a stop: `<li {...asStop}>`. */
// Not `stop`: a missing import of that would compile, as the browser's own window.stop.
export const asStop = { "data-entry-block": "" } as const;

/** Spread on a stop's element only when it should be one. */
export const stopIf = (yes: boolean | undefined) => (yes ? asStop : {});

/** Spread on the button a key presses: `<button {...act("open")}>`. */
export const act = (action: KeyAction) => ({ "data-key-action": action });

/** The selectors keys.tsx reads them by. */
export const stopSelector = "[data-entry-block]";
export const actSelector = (action: KeyAction) => `[data-key-action="${action}"]`;

/** On a row or link that opened the next column (perse): the way you went. Its stop is marked by
 * index.css, or the link itself in running text. */
export const went = (yes: boolean) => (yes ? { "data-went": "" } : {});

/** What a row opens, for the preview column and for `a` (tobine): Enter's target, said on the row. */
export const opens = (path: string) => ({ "data-opens": path });
