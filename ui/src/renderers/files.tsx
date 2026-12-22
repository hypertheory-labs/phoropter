// A file's page (lampas), arranged around the entry you came in by: that entry first, then
// what stood on the file before it, then what's been built on it since, each in the order
// it landed. Only what phoropter's file page says: no code, no git. The code is past the
// line, in an overlay for a later plan.

import { asStop } from "../app/stops.ts";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { HyperLink, sitePath, usePageContext } from "../app/links.tsx";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import { CopyAction } from "./copy.tsx";
import { GenericItem } from "./generic.tsx";
import { register, type RendererProps } from "./registry.tsx";

/** When an entry landed: the time beside its "added" commit, or its date. */
function landed(e: Item): string {
  return e.element.querySelector("time:not([itemprop])")?.getAttribute("datetime") ?? text(e, "date") ?? "";
}

function Standing({ item, from, file }: { item: Item; from?: boolean; file?: string }) {
  const url = all(item, "url")[0];
  const isNew = text(item, "new") === "true" || /\bnew\b/.test(item.element.querySelector(".meta")?.textContent ?? "");
  return (
    <li className={`py-1 ${from ? "rounded border border-sky-300 bg-sky-50 px-2" : ""}`} {...asStop}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-label font-semibold text-sky-800">{text(item, "kind")}</span>
        {url?.kind === "value"
          ? <HyperLink href={url.value} className="font-medium text-sky-800 hover:underline">{text(item, "title")}</HyperLink>
          : <span>{text(item, "title")}</span>}
        <span className="text-label text-ink-faint">
          in {text(item, "plan")}, {text(item, "date")}, <code>{text(item, "added")?.slice(0, 7)}</code>
        </span>
        {/* Phoropter's word, not a claim of the app's: the anchor was written `where (new)`. */}
        {isNew && (
          <span className="rounded bg-emerald-100 px-1.5 text-label text-emerald-800" title="Its anchor was written where (new): made by the work">
            new
          </span>
        )}
        {text(item, "where") && text(item, "where") !== file && (
          <code className="text-label text-ink-faint">{text(item, "where")}</code>
        )}
      </div>
    </li>
  );
}

/**
 * What to hand an agent from here: the file, and the entry you came in by, as references
 * that resolve without the app, the entry's title as written in its plan (flannel's rule).
 */
function HandOff({ name, entry, entryPath }: { name: string; entry?: Item; entryPath?: string }) {
  const ref = useQuery({
    queryKey: ["reference", entryPath],
    enabled: !!entry,
    queryFn: async () => {
      const res = await fetch("/api/reference", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "planName",
          name: text(entry!, "plan"),
          asBuilt: /\/as-built\//.test(entryPath ?? ""),
          entry: { kind: text(entry!, "kind"), title: text(entry!, "title") },
        }),
      });
      const reply = await res.json();
      if (!res.ok) throw new Error(reply.error);
      return reply.reference as string;
    },
  });
  // A title holding a backtick needs the double-backtick span, as a lens line does.
  const code = (v: string) => v.includes("`") ? `\`\` ${v} \`\`` : `\`${v}\``;
  const said = entry && ref.data
    ? `Looking at ${code(name)}, which I reached from ${code(ref.data)}.`
    : `Looking at ${code(name)}.`;
  return <CopyAction fixed={said} label="copy for agent" />;
}

const shown = ["name", "kind", "file", "symbol", "anchoredBy"];

function FilePage({ item }: RendererProps) {
  const ctx = usePageContext();
  const address = useLocation({ select: (l) => l.searchStr });
  const search = usePageContext().search ?? address;
  const from = new URLSearchParams(search).get("from") ?? undefined;
  const standing = items(item, "anchoredBy").slice().sort((a, b) => landed(a).localeCompare(landed(b)));
  const pathOf = (e: Item) => {
    const u = all(e, "url")[0];
    return u?.kind === "value" ? sitePath(ctx, u.value) : "";
  };
  const at = from ? standing.findIndex((e) => pathOf(e) === from) : -1;
  const pinned = at >= 0 ? standing[at] : undefined;
  const before = at >= 0 ? standing.slice(0, at) : [];
  const since = at >= 0 ? standing.slice(at + 1) : [];
  const name = text(item, "name") ?? text(item, "file");
  const section = "text-label font-semibold uppercase tracking-wide text-ink-faint";
  return (
    <article className="max-w-4xl space-y-4">
      <header className="space-y-1">
        <p className={section}>A {text(item, "kind") ?? "file"}</p>
        <h1 className="flex flex-wrap items-baseline gap-2 font-mono text-heading">
          {name}
          {name && <CopyAction fixed={name} label="copy" />}
          {name && <HandOff name={name} entry={pinned} entryPath={pinned ? pathOf(pinned) : undefined} />}
        </h1>
        <p className="text-detail text-ink-faint">
          {standing.length} {standing.length === 1 ? "entry stands" : "entries stand"} on it
          {standing.length > 0 && `, from ${new Set(standing.map((e) => text(e, "plan"))).size} plans`}.
        </p>
      </header>
      {pinned
        ? (
          <>
            <section className="space-y-1">
              <p className={section}>You came in by</p>
              <ul><Standing item={pinned} from file={name} /></ul>
            </section>
            <section className="space-y-1">
              <p className={section}>Here before it</p>
              {before.length
                ? <ul>{before.map((e, i) => <Standing key={i} item={e} file={name} />)}</ul>
                : <p className="text-detail text-ink-faint">Nothing: it came first.</p>}
            </section>
            <section className="space-y-1">
              <p className={section}>Built on it since, in the order it landed</p>
              {since.length
                ? <ol className="border-l-2 border-stone-200 pl-3">{since.map((e, i) => <Standing key={i} item={e} file={name} />)}</ol>
                : <p className="text-detail text-ink-faint">Nothing since.</p>}
            </section>
          </>
        )
        : (
          <section className="space-y-1">
            <p className={section}>Standing on it, in the order it landed</p>
            {from && <p className="text-label text-ink-faint">The entry you came from isn't among them.</p>}
            <ol className="border-l-2 border-stone-200 pl-3">{standing.map((e, i) => <Standing key={i} item={e} file={name} />)}</ol>
          </section>
        )}
      {item.values.some((v) => !shown.includes(v.name)) && <GenericItem item={item} skip={shown} />}
    </article>
  );
}

register("page:place", { id: "place", label: "around where you came in", component: FilePage });
