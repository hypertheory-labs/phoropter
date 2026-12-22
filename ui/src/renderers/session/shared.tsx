// Part of the session (bolting): what the session's parts share: the button styles, the gap between panels, the focus hooks.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { text } from "../../microdata/microdata.ts";
import { post } from "../lenses.tsx";
import { asks } from "./draft.tsx";

export const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-label text-ink-soft hover:bg-stone-100";
export const primary = "rounded bg-stone-800 px-2 py-0.5 text-label text-white hover:bg-stone-700 disabled:opacity-50";
export const heading = "text-label font-semibold uppercase tracking-wide text-ink-faint";

/** The floor showing between panels (Niri's gap), and around them. */
export const gap = 8;

// the focus

/** A new focus is a new session: the panels close, and the home opens on it (Jeff). */
export function useSetFocus() {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (file: string | null) => (await post({ action: "focus", file })).file as string | null,
    onSuccess: (file) => {
      client.setQueryData(["focus"], file);
      client.invalidateQueries({ queryKey: ["page", "local"] });
      router.navigate({ href: "/s/" });
    },
  });
}

/** Leaving the session (tammy, barege): asks by name, since the focus is what the agent reads,
 * then drops it and lands on the doors. The status line's "leave" and `space l` both run it. */
export function useLeaveSession(): (focus: string) => Promise<void> {
  const client = useQueryClient();
  const router = useRouter();
  return async (focus) => {
    const name = focus.replace(/^.*\//, "").replace(/\.md$/, "");
    if (!confirm(`Leave the session "${name}"? The focus is dropped, and the agent sees no session.`)) return;
    await post({ action: "focus", file: null });
    client.setQueryData(["focus"], null);
    client.invalidateQueries({ queryKey: ["page", "local"] });
    router.navigate({ href: "/s/" });
  };
}

export const typingNow = () => {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement | null)?.isContentEditable;
};
