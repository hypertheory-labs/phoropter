// "copy for Claude" (flannel): something that resolves without the app. A reference
// with the title as written, a lens's file, a snapshot with the commit it was read at;
// never the app's own address.

import { useState } from "react";
import { usePageContext } from "../app/links.tsx";
import { type Item, text } from "../microdata/microdata.ts";
import { GenericItem } from "./generic.tsx";
import type { RendererProps } from "./registry.tsx";
import { Icon } from "../app/Icon.tsx";

const button = "rounded border border-stone-300 bg-white px-2 py-0.5 text-xs text-stone-600 hover:bg-stone-100";

async function referenceFor(copy: NonNullable<ReturnType<typeof usePageContext>["copy"]>, entry?: Item) {
  const res = await fetch("/api/reference", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...copy,
      entry: entry ? { kind: text(entry, "kind") ?? "", title: text(entry, "title") ?? "" } : undefined,
    }),
  });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error ?? `The server answered ${res.status}.`);
  return reply.reference as string;
}

/** Copies `fixed` when given; otherwise the reference for the entry, or the whole page's. */
export function CopyAction({ entry, fixed, label = "copy for Claude" }: { entry?: Item; fixed?: string; label?: string }) {
  const ctx = usePageContext();
  const [shown, setShown] = useState<{ text: string; copied: boolean } | undefined>();
  const [error, setError] = useState<string | undefined>();
  if (!fixed && !ctx.copy) return null;
  const copy = async () => {
    setError(undefined);
    try {
      const value = fixed ?? await referenceFor(ctx.copy!, entry);
      try {
        await navigator.clipboard.writeText(value);
        setShown({ text: value, copied: true });
      } catch {
        // No clipboard (not a secure context, or refused): show it, selected, to copy by hand.
        setShown({ text: value, copied: false });
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline gap-2">
      <button
        type="button"
        className={button}
        onClick={copy}
        data-key-action="copy"
        title="A reference Claude can resolve, with no host or port"
      >
        <Icon name="copy" className="mr-1" />{label}
      </button>
      {shown && (
        shown.copied
          ? <code className="truncate text-xs text-emerald-700" title={shown.text}>copied: {shown.text}</code>
          : (
            <input
              readOnly
              autoFocus
              value={shown.text}
              onFocus={(e) => e.target.select()}
              className="min-w-[20rem] rounded border border-stone-300 px-1 font-mono text-xs"
            />
          )
      )}
      {error && <span className="text-xs text-rose-700">{error}</span>}
    </span>
  );
}

// a snapshot: its file, as of the commit that last wrote it, since its page is always the latest

export function SnapshotPage({ item }: RendererProps) {
  const file = text(item, "file");
  const taken = text(item, "taken");
  return (
    <div className="space-y-2">
      {file && <CopyAction fixed={taken ? `${file}, as of ${taken.slice(0, 7)}` : file} />}
      <GenericItem item={item} />
    </div>
  );
}

// Registered in views.tsx, after the view's own renderer, which leads (bombazine).
