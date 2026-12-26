// A view's page (bombazine): the claim leads, signed; what landed since is the retake's
// agenda; the evidence is a tree from each decision to where it lives now. A view is held,
// not written on: nothing here writes, and a view changes only by a retake, a commit.

import { asStop } from "../app/stops.ts";
import { useQuery } from "@tanstack/react-query";
import { pageQuery } from "../app/api.ts";
import { HyperLink, sitePath, usePageContext, withFrom } from "../app/links.tsx";
import { EnhanceButton, HistoryButton } from "../app/zoom.tsx";
import { useHeadCommit } from "../lens/resolve.ts";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import { CopyAction, SnapshotPage } from "./copy.tsx";
import { GenericItem } from "./generic.tsx";
import { labelled } from "./lenses.tsx";
import { codeKind } from "./evidence.ts";
import { kindLook } from "./marks.tsx";
import { ItemView, register, type RendererProps } from "./registry.tsx";

/** The text phoropter puts beside a link, as the profile says it does ("as text beside it"). */
function beside(el: Element): string {
  const next = el.nextElementSibling;
  return next?.classList.contains("meta") ? (next.textContent ?? "").replace(/\s+/g, " ").trim() : "";
}

/** Where a file is now, or that its lines moved or went: drift, said loud. */
const drifted = (where: string) => /removed|replaced|moved|renamed|not found|gone/i.test(where);

/** Labelled paragraphs, read only: "How sure we are:" as a chip, as on a lens (tattersall). */
function Prose({ item, name }: { item: Item; name: string }) {
  const v = all(item, name)[0];
  if (!v) return null;
  return (
    <div className="space-y-2 text-ink-soft">
      {Array.from(v.element.children).map((el, i) => {
        const first = el.firstChild;
        const m = first?.nodeType === 3 ? labelled.exec(first.textContent ?? "") : null;
        let shown = el;
        if (m) {
          shown = el.cloneNode(true) as Element;
          shown.firstChild!.textContent = (first!.textContent ?? "").slice(m[0].length);
        }
        return (
          <div key={i}>
            {m && <span className="mr-1.5 rounded bg-stone-200 px-1.5 py-0.5 text-label font-semibold text-ink-soft">{m[1]}</span>}
            <SafeHtml element={shown} as="span" />
          </div>
        );
      })}
    </div>
  );
}

const isAgainst = (ev: Item) => /^\s*Against:/.test(all(ev, "note")[0]?.element.textContent ?? "");

/** The lines "line 26" or "lines 10–12" name, as phoropter writes where code is now. */
function linesIn(now: string): { start?: number; end?: number } {
  const m = /lines? (\d+)(?:\s*[–-]\s*(\d+))?/.exec(now);
  return m ? { start: Number(m[1]), end: Number(m[2] ?? m[1]) } : {};
}

/** A citation in a view's evidence (sacking): its address, opened in a new tab, and its commit. */
function Citation({ cite }: { cite: Item }) {
  const url = all(cite, "url")[0];
  const href = url?.kind === "value" ? url.value : undefined;
  const commit = text(cite, "commit");
  return (
    <>
      <span className="rounded bg-mark-quiet px-1.5 py-0.5 text-label font-semibold text-mark-quiet-ink">citation</span>
      {href
        ? <a href={href} target="_blank" rel="noreferrer" className="break-all text-detail text-sky-800 hover:underline">{href}</a>
        : <code className="text-detail">{text(cite, "written")}</code>}
      <span className="text-label text-ink-faint">{commit ? `at ${commit.slice(0, 7)}` : "at no commit"}</span>
    </>
  );
}

function Evidence({ item }: { item: Item }) {
  const ctx = usePageContext();
  const head = useHeadCommit(ctx.site);
  const anchor = items(item, "anchor")[0];
  const where = anchor ? text(anchor, "where") : undefined;
  const target = anchor ? all(anchor, "target")[0] : undefined;
  const views = anchor ? items(anchor, "view") : [];
  const generated = views.find((v) => text(v, "role") === "generated") ?? views[0];
  const status = generated ? text(generated, "status") : undefined;
  const note = all(item, "note")[0];
  const against = isAgainst(item);
  const reaches = all(item, "reaches");
  const explainedBy = all(item, "explainedBy");
  const other = all(item, "snapshotEvidence")[0];
  // Another repository's page or file (cretonne): never resolved, never code.
  const cite = items(item, "cites")[0];
  const isCode = !target && !other && !cite;
  const [kind, ...rest] = (target?.element.textContent ?? "").split(":");
  const title = rest.join(":").trim();
  return (
    <li className="border-l-2 border-sky-200 py-2 pl-3" {...asStop} id={item.element.getAttribute("id") ?? undefined}>
      <div className="flex flex-wrap items-baseline gap-2">
        {target && target.kind === "value"
          ? (
            <>
              {title && <span className={`rounded px-1.5 py-0.5 text-label font-semibold ${kindLook(kind)}`}>{kind}</span>}
              <HyperLink href={target.value} className="font-medium text-sky-800 hover:underline">{title || kind}</HyperLink>
              <span className="text-label text-ink-faint">{beside(target.element)}</span>
            </>
          )
          : other && other.kind === "value"
          ? (
            <>
              <span className="rounded bg-mark-quiet px-1.5 py-0.5 text-label font-semibold text-mark-quiet-ink">view</span>
              <HyperLink href={other.value} className="font-medium text-sky-800 hover:underline">{other.element.textContent}</HyperLink>
            </>
          )
          : cite
          ? <Citation cite={cite} />
          : (
            <>
              <span className="rounded bg-mark-quiet px-1.5 py-0.5 text-label font-semibold text-mark-quiet-ink">{codeKind(where, generated)}</span>
              <code className="text-detail">{where}</code>
            </>
          )}
        {status && status !== "found" && status !== "no-quote" && (
          <span className="rounded bg-rose-100 px-1.5 text-label text-rose-800" title={generated && text(generated, "note")}>{status}</span>
        )}
        {where && <CopyAction fixed={where} label="copy" />}
      </div>
      {note && (
        <SafeHtml
          element={note.element}
          className={`mt-1 text-detail ${against ? "rounded bg-rose-50 px-2 py-1 text-rose-900" : "text-ink-soft"}`}
        />
      )}
      {isCode && generated && <div className="mt-1"><ItemView name="view" item={generated} /></div>}
      {isCode && (
        explainedBy.length
          ? (
            <p className="mt-1 text-label text-ink-faint">
              explained by{" "}
              {explainedBy.map((e, i) =>
                e.kind === "value" && (
                  <span key={i}>
                    {i > 0 && ", "}
                    <HyperLink href={e.value} className="text-sky-800 hover:underline">{e.element.textContent}</HyperLink>
                  </span>
                )
              )}
            </p>
          )
          // A fact, not a fault: "unexplained isn't lesser" (phoropter, 2026-12-17).
          : <p className="mt-1 text-label text-ink-faint">No plan explains this code yet.</p>
      )}
      {reaches.length > 0 && (
        <ul className="mt-1 space-y-0.5 border-l border-stone-200 pl-3 text-detail">
          {reaches.map((r, i) => {
            if (r.kind !== "value") return null;
            const now = beside(r.element);
            // Code it reaches is a stop of its own, and enhance opens it at HEAD, at its line.
            const file = /\/files\//.test(r.value) ? r.element.textContent?.trim() : undefined;
            return (
              <li key={i} className="flex flex-wrap items-baseline gap-2" {...asStop}>
                <span className="text-ink-faint">↳</span>
                <HyperLink
                  href={target?.kind === "value" ? withFrom(r.value, sitePath(ctx, target.value)) : r.value}
                  className="font-mono text-label text-ink-soft hover:underline"
                >
                  {r.element.textContent}
                </HyperLink>
                {now && (
                  <span className={`text-label ${drifted(now) ? "rounded bg-amber-100 px-1 text-amber-900" : "text-ink-faint"}`}>{now}</span>
                )}
                {file && head && (
                  <EnhanceButton
                    target={{ file, commit: head, ...linesIn(now), entry: target?.kind === "value" ? sitePath(ctx, target.value) : undefined }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

const shown = [
  "title", "file", "at", "taken", "takenDate", "snapshotView", "viewSource", "intro", "itemCount",
  "codeCount", "unexplained", "evidence", "closing", "since", "earlier", "walkthrough",
];

function ViewPage({ item }: RendererProps) {
  const file = text(item, "file");
  const taken = text(item, "taken");
  const source = text(item, "viewSource") ?? "";
  const evidence = items(item, "evidence");
  const against = evidence.filter(isAgainst).length;
  const since = all(item, "since");
  const earlier = items(item, "earlier");
  // The view's long forms (drill): view, then walkthrough, then code.
  const walkthroughs = all(item, "walkthrough");
  const view = all(item, "snapshotView")[0];
  return (
    <article className="max-w-4xl space-y-4">
      <header className="space-y-2">
        <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">A view · {text(item, "title")}</p>
        {view && <SafeHtml element={view.element} className="text-heading leading-snug text-ink" />}
        <p className="flex flex-wrap items-baseline gap-2 text-detail text-ink-faint">
          <span>— {source}</span>
        </p>
        <p className="flex flex-wrap items-baseline gap-x-3 text-label text-ink-faint" data-page-actions>
          <span>at <code>{text(item, "at")?.slice(0, 7)}</code>, taken {text(item, "takenDate")}</span>
          <span>{evidence.length} pieces of evidence</span>
          <span>{text(item, "codeCount") ?? 0} code</span>
          {Number(text(item, "unexplained") ?? 0) > 0 && <span>{text(item, "unexplained")} no plan explains</span>}
          <span className={against ? "text-rose-800" : ""}>{against} against</span>
          {file && <CopyAction fixed={taken ? `${file}, as of ${taken.slice(0, 7)}` : file} />}
          {file && taken && <HistoryButton file={file} taken={taken} />}
        </p>
      </header>
      {since.length > 0 && (
        <section className="rounded border border-amber-300 bg-amber-50 p-3 text-detail">
          <p className="mb-1 font-medium text-amber-900">
            Landed since this view: {since.length}. A retake weighs {since.length === 1 ? "it" : "them"}.
          </p>
          <ul className="space-y-0.5">
            {since.map((s, i) =>
              s.kind === "value" && (
                <li key={i}>
                  <HyperLink href={s.value} className="text-sky-800 hover:underline">{s.element.textContent}</HyperLink>
                  <span className="ml-2 text-label text-ink-faint">{beside(s.element)}</span>
                </li>
              )
            )}
          </ul>
        </section>
      )}
      <Prose item={item} name="intro" />
      {walkthroughs.length > 0 && (
        <section className="space-y-0.5 text-detail">
          <p className="text-label font-semibold uppercase tracking-wide text-ink-faint">Walk through it</p>
          <ul className="space-y-0.5">
            {walkthroughs.map((w, i) =>
              w.kind === "value" && (
                <li key={i} {...asStop}>
                  <HyperLink href={w.value} className="font-medium text-sky-800 hover:underline">{w.element.textContent}</HyperLink>
                  <span className="ml-2 text-label text-ink-faint">{beside(w.element)}</span>
                </li>
              )
            )}
          </ul>
        </section>
      )}
      <ol className="space-y-1">{evidence.map((ev, i) => <Evidence key={i} item={ev} />)}</ol>
      <Prose item={item} name="closing" />
      {earlier.length > 0 && (
        <section className="text-detail text-ink-soft">
          <p className="mb-1 text-label font-semibold uppercase tracking-wide text-ink-faint">Earlier takes</p>
          <ul className="space-y-0.5">
            {earlier.map((e, i) => (
              <li key={i}>
                <code className="text-label">{text(e, "commit")?.slice(0, 7)}</code> {text(e, "date")}: {text(e, "snapshotView")}
              </li>
            ))}
          </ul>
        </section>
      )}
      {item.values.some((v) => !shown.includes(v.name)) && (
        <details className="text-detail">
          <summary className="cursor-pointer text-ink-faint">Everything else on the page</summary>
          <GenericItem item={item} skip={shown} />
        </details>
      )}
    </article>
  );
}

register("page:snapshot", { id: "view", label: "the view", component: ViewPage });

/**
 * One view in a list: its claim, its commit, and whether anything landed since. The views
 * list doesn't carry that; the home does (sinceCount, chintz), so it's read from there.
 */
function ViewRow({ item }: RendererProps) {
  const ctx = usePageContext();
  // "Landed since" is this repository's count; another repository's view has none here (frieze).
  const home = useQuery({ ...pageQuery(ctx.site, ""), enabled: !ctx.root });
  const url = text(item, "url") ?? "";
  const tail = url.replace(/^.*?(snapshots\/[^/]+\/?)$/, "$1");
  const onHome = !ctx.root && home.data?.page.main
    ? items(home.data.page.main, "snapshot").find((s) => (text(s, "url") ?? "").endsWith(tail))
    : undefined;
  const since = onHome ? Number(text(onHome, "sinceCount") ?? 0) : undefined;
  return (
    // A stop (frieze): a list of views, the record's or a remote's, is walked by keys like any other.
    <div {...asStop} className="space-y-0.5 border-l-2 border-sky-200 py-1.5 pl-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <HyperLink href={url} className="font-medium text-sky-800 hover:underline">{text(item, "title")}</HyperLink>
        <span className="text-label text-ink-faint">at <code>{text(item, "at")?.slice(0, 7)}</code></span>
        {since !== undefined && (
          since > 0
            ? <span className="rounded bg-amber-100 px-1.5 text-label text-amber-900">{since} landed since: retake?</span>
            : <span className="text-label text-ink-faint">nothing landed since</span>
        )}
      </div>
      <p className="text-detail text-ink-soft">{text(item, "snapshotView")}</p>
    </div>
  );
}

register("snapshot", { id: "row", label: "view, with staleness", component: ViewRow });
register("page:snapshot", { id: "snapshot", label: "every property, with copy", component: SnapshotPage });
