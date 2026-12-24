// The shapes the workshop's endpoints take and give, as the Go server in
// internal/workshop speaks them (serge). They were the TypeScript server's own
// types in phoropter-ui; the client keeps them so it can be checked against them.

import type { Answer } from "./notes.ts";
import type { Place } from "./lenses.ts";

export type Target =
  | { kind: "draft"; sha256: string }
  // A lens's notes, beside it (cheesecloth); the hash is the lens as the page read it.
  | { kind: "lens"; file: string; sha256: string };

export type NotesRequest =
  & { target: Target }
  & (
    | { action: "comment"; entry?: { kind: string; title: string }; text: string }
    | { action: "answer"; prompt: { kind: string; text: string }; answer: Answer }
    | { action: "read" | "delete"; note: { heading: string; quote: string } }
    | { action: "edit"; note: { heading: string; quote: string }; text: string }
    // On a lens (cheesecloth): a note on an item or a paragraph, one added with a label, and
    // every note with where it belongs.
    | { action: "lens-note"; place: Place; text: string }
    | { action: "lens-add"; label: string; text: string }
    | { action: "lens-list" }
  );

export interface LensNote {
  heading: string;
  quote: string;
  comment: string;
  author: string;
  /** Where it shows: its place, "whole" with no quote, "loose" when its quote is gone. */
  place: Place | "whole" | "loose";
}


export type LensRequest =
  | {
    action: "append";
    /** An existing lens's file, or a new lens's name. */
    lens: { file: string } | { name: string };
    /** The plan's file, or (from a list that gives only names) its name (corduroy). */
    plan?: string;
    /** Or a view's file, or a file in the repository, as written (matelasse). */
    reference?: string;
    planName?: string;
    entry?: { kind: string; title: string };
    firstCommit?: string;
  }
  | { action: "create"; name: string; intro: string; firstCommit?: string }
  | { action: "focus"; file?: string | null }
  | { action: "read"; file: string }
  | { action: "save"; file: string; text: string; sha256: string }
  // Which lenses have notes waiting beside them (cheesecloth).
  | { action: "waiting" }
  // Every lens, read from drafts/lenses/ (matelasse): phoropter's lens pages aren't read.
  | { action: "list" };

export interface LensSummary {
  file: string;
  title: string;
  /** The intro's first paragraph, as markdown: where the lens is heading. */
  direction: string;
  count: number;
  /** When the file last changed, for ordering by last touched. */
  modified: number;
  waiting: boolean;
  /** Who asked, in a whole-lens note, for it to be dropped (fustian). */
  dropAskedBy?: string;
}


/** Who asked for a lens to be dropped, from its notes beside it. */

export interface Site {
  id: string;
  title: string;
  url: string;
  /** Only the site for the repository at hand takes notes and lenses. */
  local: boolean;
}

export interface SitesBody {
  sites: Site[];
  repo: string;
  /** Why the repository at hand has no site, when it hasn't. */
  localProblem?: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
}

export interface Settings {
  bookmarks: Bookmark[];
  /** The renderer chosen for each property name. */
  renderers: Record<string, string>;
  /** Who a note says wrote it: git's user.name, or $USER, the first time (dimity). */
  author?: string;
  /** The lens "+ lens" offers first: the last one added to (chiffon). */
  lastLens?: string;
  /** "system" when absent (velveteen). */
  theme?: "system" | "light" | "dark";
  /** A person's own key bindings, command to key (genappe): checked by app/keymap.ts. */
  keys?: Record<string, string>;
  /** The order chosen for each of the record's lists, list to order (chambord). */
  sort?: Record<string, string>;
}
