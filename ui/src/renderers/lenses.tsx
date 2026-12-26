// Lenses (chiffon): a lens drawn from its items, filtered by kind; "+ lens" on entries and
// plans; and the whole lens edited as markdown. The app reads lenses from drafts/lenses/
// itself (matelasse); phoropter's lens pages aren't read.
//
// Split into parts (camlet), as bolting split the session; this file re-exports them, so imports don't change.

export * from "./lenses/notes.tsx";
export * from "./lenses/item.tsx";
export * from "./lenses/arrange.tsx";
export * from "./lenses/outline.tsx";
export * from "./lenses/view.tsx";
export * from "./lenses/action.tsx";
