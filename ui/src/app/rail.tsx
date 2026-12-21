// The rail (duffel, tried first as a scratch build): when there's a ground (a session's lens, or a
// draft up), a thin strip on the left names it, all the time, so walking off it, or looking
// away, never loses it. Soft while you're on the ground; strong when you've walked off it. Its
// colour is the ground's, shared with every title bar (gabardine: tokens.css). A click, or
// space h, steps back on.

import { useQuery } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { pageQuery } from "./api.ts";
import { post } from "../renderers/lenses.tsx";
import { text } from "../microdata/microdata.ts";

export function Rail({ focus, libraryOpen }: { focus: string | null | undefined; libraryOpen: boolean }) {
  const router = useRouter();
  const location = useRouterState({ select: (s) => s.location });
  const draft = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  const draftUp = !!draft.data && draft.data.status < 400 && draft.data.page.kind === "draft";
  const lens = useQuery({
    queryKey: ["rail-lens", focus],
    enabled: !!focus && !draftUp,
    queryFn: async () => (await post({ action: "read", file: focus! })).text as string,
  });
  const kind = draftUp ? "Draft" : focus ? "Session" : undefined;
  const title = draftUp
    ? (draft.data?.page.main ? text(draft.data.page.main, "title") : undefined) ?? "the draft"
    : (lens.data?.match(/^# (.+)$/m)?.[1] ?? focus?.replace(/^drafts\/lenses\//, "").replace(/\.md$/, ""));
  const face = (location.search as { face?: string }).face;
  const onGround = location.pathname === "/s/" && (!face || face === "session" || face === "draft") && !libraryOpen;

  useEffect(() => {
    document.body.style.paddingLeft = kind ? "2rem" : "";
    return () => void (document.body.style.paddingLeft = "");
  }, [kind]);

  // The ground's colour, for everything that wears it (gabardine).
  useEffect(() => {
    document.documentElement.dataset.ground = kind?.toLowerCase() ?? "none";
  }, [kind]);

  if (!kind) return null;
  const tone = onGround
    ? "border-ground-line bg-ground-soft text-ground-ink-soft"
    : "border-ground-edge bg-ground-strong text-ground-ink";
  return (
    <button
      type="button"
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => router.navigate({ href: "/s/" })}
      title={`${kind}: ${title}. ${onGround ? "You're on it." : "Back to it (space h)."}`}
      className={`fixed bottom-7 left-0 top-0 z-[55] flex w-8 items-center justify-center border-r ${tone} hover:brightness-95`}
      data-rail={onGround ? "on" : "off"}
    >
      <span className="whitespace-nowrap text-label font-semibold [writing-mode:vertical-rl] rotate-180">
        {kind}: {title}
        {!onGround && <span className="ml-2 font-normal opacity-85">· space h</span>}
      </span>
    </button>
  );
}
