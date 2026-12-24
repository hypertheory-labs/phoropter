// The first renderers written for the profile's items. Each shows what it knows how to
// draw, and hands anything else to the generic view, so nothing on a page is hidden.

import { asStop, stopIf } from "../app/stops.ts";
import { useContext, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { pageQuery } from "../app/api.ts";
import { EnhanceButton, targetOf, ZoomFrom } from "../app/zoom.tsx";
import { all, type Item, items, text, type Value } from "../microdata/microdata.ts";
import { HyperLink, usePageContext, withFrom } from "../app/links.tsx";
import { CodeLine, highlight } from "../app/highlight.tsx";
import { SafeHtml } from "../app/SafeHtml.tsx";
import { GenericItem, ValueView } from "./generic.tsx";
import { AnchorStops, ItemView, register, type RendererProps } from "./registry.tsx";
import { NoteAction } from "./annotating.tsx";
import { LensAction } from "./lenses.tsx";
import { CopyAction } from "./copy.tsx";
import { kindLook, StatusMark } from "./marks.tsx";
import { listKey, sortRows, useSort } from "../app/sorts.ts";

function first(item: Item, name: string): Value | undefined {
  return item.values.find((v) => v.name === name);
}

function Rich({ item, name, className, as }: { item: Item; name: string; className?: string; as?: "div" | "span" }) {
  const v = first(item, name);
  return v ? <SafeHtml element={v.element} className={className} as={as} /> : null;
}

/** Any property values that are links, as a row of them. */
function Links({ item, names }: { item: Item; names: string[] }) {
  const links = item.values.filter((v): v is Extract<Value, { kind: "value" }> =>
    v.kind === "value" && names.includes(v.name)
  );
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-detail">
      {links.map((v, i) => (
        <span key={i}>
          <span className="mr-1 font-mono text-label text-ink-faint">{v.name}</span>
          <ValueView value={v} />
        </span>
      ))}
    </div>
  );
}

/** An anchor's "file page", carrying the entry it sits in as `?from=` (lampas). */
function PlaceLink({ anchor }: { anchor: Item }) {
  const ctx = usePageContext();
  const place = anchor.values.find((v) => v.name === "place" && v.kind === "value");
  if (!place || place.kind !== "value") return null;
  const entryId = anchor.element.closest('[itemprop~="entry"]')?.getAttribute("id");
  const from = entryId ? `${ctx.path}#${entryId}` : undefined;
  return (
    <span>
      <span className="mr-1 font-mono text-label text-ink-faint">place</span>
      <HyperLink href={withFrom(place.value, from)} rel="anchored-at" className="text-sky-800 hover:underline">
        {place.element.textContent}
      </HyperLink>
    </span>
  );
}

function Leftovers({ item, shown }: { item: Item; shown: string[] }) {
  const rest = item.values.some((v) => !shown.includes(v.name));
  return rest ? <GenericItem item={item} skip={shown} /> : null;
}

function KindBadge({ kind }: { kind?: string }) {
  if (!kind) return null;
  return (
    <span className={`rounded px-1.5 py-0.5 text-label font-semibold ${kindLook(kind)}`}>
      {kind}
    </span>
  );
}

// entry

const entryShown = ["kind", "title", "anchor", "reason", "source", "verdict", "answeredBy", "answers", "anchoredBy"];

function Entry({ item }: RendererProps) {
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-baseline gap-2 text-heading font-semibold">
        <KindBadge kind={text(item, "kind")} />
        <Rich item={item} name="title" as="span" />
      </h2>
      {/* The reason first, then what it can be checked against (the file has them the other way). */}
      <Rich item={item} name="reason" className="reading" />
      {text(item, "verdict") && (
        <p className="text-detail">
          <span className="font-mono text-label text-ink-faint">verdict</span> <strong>{text(item, "verdict")}</strong>
        </p>
      )}
      <Links item={item} names={["answeredBy", "answers"]} />
      {items(item, "anchor").map((a, i) => <ItemView key={i} name="anchor" item={a} />)}
      <Links item={item} names={["anchoredBy"]} />
      <Leftovers item={item} shown={entryShown} />
    </section>
  );
}

register("entry", { id: "card", label: "card", component: Entry });

/** One line per entry: for reading a plan's shape before its reasons. */
function EntryLine({ item }: RendererProps) {
  const anchors = items(item, "anchor").map((a) => text(a, "where")).filter(Boolean);
  return (
    <div className="flex items-baseline gap-2 border-b border-stone-100 py-1">
      <KindBadge kind={text(item, "kind")} />
      <Rich item={item} name="title" as="span" className="font-medium" />
      {anchors.length > 0 && <span className="truncate font-mono text-label text-ink-faint">{anchors.join(" · ")}</span>}
    </div>
  );
}

register("entry", { id: "line", label: "one line", component: EntryLine });

// anchor

const anchorShown = ["where", "quote", "new", "note", "place", "target", "view", "alreadyHere", "openGuessHere", "touchesSnapshot"];

/** On a draft's anchor (baize): how many landed entries are already at its place, naming any
 * open guess, since this work might be its test; the file page lists the rest. And each snapshot
 * that rests on it, by name, since its look holds the view. */
function AlreadyHere({ anchor }: { anchor: Item }) {
  const here = all(anchor, "alreadyHere");
  const opens = all(anchor, "openGuessHere").filter((v) => v.kind === "value");
  const snapshots = all(anchor, "touchesSnapshot").filter((v) => v.kind === "value");
  if (!here.length && !snapshots.length) return null;
  const link = (v: Value, i: number, rel?: string) =>
    v.kind === "value" && (
      <span key={i}>
        {i > 0 && "; "}
        <HyperLink href={v.value} rel={rel} className="text-sky-800 hover:underline">{v.element.textContent}</HyperLink>
      </span>
    );
  return (
    <>
      {here.length > 0 && (
        <p className="text-detail text-ink-soft">
          <span className="mr-1 font-mono text-label text-ink-faint">already here</span>
          {here.length} {here.length === 1 ? "entry" : "entries"}
          {opens.length > 0 && <>, {opens.length === 1 ? "one an open guess" : `${opens.length} open guesses`}: {opens.map((v, i) => link(v, i, "already-here"))}</>}
          {opens.length === 0 && <span className="text-ink-faint">; the file page lists them</span>}
        </p>
      )}
      {snapshots.length > 0 && (
        <p className="text-detail text-ink-soft">
          <span className="mr-1 font-mono text-label text-ink-faint">rests on this</span>
          {snapshots.map((v, i) => link(v, i))}
        </p>
      )}
    </>
  );
}

function Anchor({ item }: RendererProps) {
  const views = items(item, "view");
  const generated = views.findIndex((v) => text(v, "role") === "generated");
  const [shown, setShown] = useState(generated >= 0 ? generated : views.length - 1);
  const isNew = text(item, "new") === "true";
  const stop = useContext(AnchorStops);
  return (
    <div className="space-y-1 rounded border border-stone-200 bg-stone-50 p-2 text-detail" {...stopIf(!!stop)}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono text-label text-ink-faint">{isNew ? "where (new)" : "where"}</span>
        <code className="font-mono">{text(item, "where")}</code>
        <PlaceLink anchor={item} />
        <Links item={item} names={["target"]} />
      </div>
      {first(item, "quote") && (
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-label text-ink-faint">quote</span>
          <code className="whitespace-pre-wrap font-mono text-label">{text(item, "quote")}</code>
        </div>
      )}
      {first(item, "note") && <Rich item={item} name="note" className="text-ink-soft" />}
      <AlreadyHere anchor={item} />
      {views.length > 0 && (
        <div>
          <div className="flex gap-1">
            {views.map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setShown(i)}
                className={`rounded-t px-2 py-0.5 text-label ${
                  i === shown ? "bg-white font-semibold text-ink" : "text-ink-faint hover:text-ink"
                }`}
              >
                {text(v, "role")} <StatusMark status={text(v, "status")} />
              </button>
            ))}
          </div>
          {views[shown] && <ItemView name="view" item={views[shown]} />}
        </div>
      )}
      <Leftovers item={item} shown={anchorShown} />
    </div>
  );
}

register("anchor", { id: "tabs", label: "views as tabs", component: Anchor });

// view

const viewShown = ["role", "commit", "status", "file", "matches", "match", "startLine", "endLine", "note", "codeStart", "code", "sameAs"];

/** The code, numbered, with the quote's lines marked. The nth codeStart is the nth code's. */
function Code({ item }: { item: Item }) {
  const starts = all(item, "codeStart").map((v) => Number(v.kind === "value" ? v.value : 0));
  const codes = all(item, "code");
  const marked = items(item, "match").map((m) => [Number(text(m, "startLine")), Number(text(m, "endLine"))]);
  const isMarked = (n: number) => marked.some(([a, b]) => n >= a && n <= b);
  return (
    <>
      {codes.map((c, i) => {
        const lines = highlight((c.kind === "value" ? c.value : "").replace(/\n$/, ""), text(item, "file"));
        const start = starts[i] ?? 1;
        return (
          <pre key={i} className="code-view overflow-x-auto rounded py-2 text-label leading-5">
            {lines.map((line, j) => (
              <div key={j} className={isMarked(start + j) ? "bg-amber-500/25" : undefined}>
                <span className="line-number inline-block w-12 select-none pr-3 text-right">{start + j}</span>
                <CodeLine pieces={line} />
              </div>
            ))}
          </pre>
        );
      })}
    </>
  );
}

function View({ item }: RendererProps) {
  const ctx = usePageContext();
  const from = useContext(ZoomFrom);
  const entryId = item.element.closest('[itemprop~="entry"]')?.getAttribute("id");
  // Only code: an anchor at a file or a symbol links its place; one at an entry or a plan doesn't.
  const anchorEl = item.element.closest('[itemprop~="anchor"]');
  // In a view's evidence, an anchor with no entry or plan target is code by definition, whether
  // or not a plan anchors its file, and enhance reads it from git (sacking).
  const inEvidence = !!anchorEl?.closest('[itemprop~="evidence"]') && !anchorEl?.querySelector('[itemprop~="target"]');
  const atCode = !anchorEl || inEvidence || !!anchorEl.querySelector('[itemprop~="place"]');
  const target = atCode ? targetOf(item, from ?? (entryId ? `${ctx.path}#${entryId}` : undefined)) : undefined;
  return (
    <div className="space-y-1 rounded-b rounded-tr bg-white p-2">
      <div className="flex flex-wrap items-baseline gap-2 text-label text-ink-soft">
        {target && <EnhanceButton target={target} />}
        <span className="font-semibold">{text(item, "status")}</span>
        <span className="font-mono">{text(item, "file")}</span>
        <span className="font-mono text-ink-faint" title={text(item, "commit")}>{text(item, "commit")?.slice(0, 7)}</span>
        {first(item, "note") && <Rich item={item} name="note" as="span" className="text-ink-faint" />}
      </div>
      <Code item={item} />
      <Leftovers item={item} shown={viewShown} />
    </div>
  );
}

register("view", { id: "code", label: "code", component: View });

/**
 * Where a quote's lines went (jersey): what phoropter says, then those lines as code, the
 * one most like the quote marked. A guess phoropter labels as one, shown as it says it.
 */
function Trace({ item }: RendererProps) {
  const start = Number(text(item, "codeStart") ?? text(item, "startLine") ?? 1);
  const markedLine = Number(text(item, "markedLine") ?? 0);
  const code = all(item, "code")[0];
  const lines = code?.kind === "value" ? highlight(code.value.replace(/\n$/, ""), text(item, "file")) : [];
  return (
    <div className="space-y-1">
      <p className="rounded bg-amber-50 px-2 py-1 text-label text-amber-900">{text(item, "note")}</p>
      {lines.length > 0 && (
        <pre className="code-view overflow-x-auto rounded py-2 text-label leading-5">
          {lines.map((line, j) => (
            <div key={j} className={start + j === markedLine ? "bg-amber-500/25" : undefined}>
              <span className="line-number inline-block w-12 select-none pr-3 text-right">{start + j}</span>
              <CodeLine pieces={line} />
            </div>
          ))}
        </pre>
      )}
    </div>
  );
}

register("trace", { id: "code", label: "where it went, as code", component: Trace });

// plan, in a list

const planRowShown = ["url", "title", "name", "date", "added", "base", "entryCount", "asBuilt", "revisits"];

function PlanRow({ item }: RendererProps) {
  const url = first(item, "url");
  return (
    // A stop (harrateen): enter follows the title, into the next column in a trail.
    <div {...asStop} className="flex flex-wrap items-baseline gap-x-3 border-b border-stone-100 py-1.5">
      {url && url.kind === "value"
        ? (
          <HyperLink href={url.value} className="font-medium text-sky-800 hover:underline">
            <Rich item={item} name="title" as="span" />
          </HyperLink>
        )
        : <Rich item={item} name="title" as="span" />}
      <span className="text-label text-ink-faint">
        {text(item, "name")} · {text(item, "date")}
        {text(item, "entryCount") && <> · {text(item, "entryCount")} entries</>}
      </span>
      <PlanMarks item={item} />
    </div>
  );
}

/** A plan's as-built and what it revisits, said as words in the row's quiet type (ripstop). */
function PlanMarks({ item }: { item: Item }) {
  const asBuilt = first(item, "asBuilt");
  const revisits = item.values.filter((v): v is Extract<Value, { kind: "value" }> => v.kind === "value" && v.name === "revisits");
  if (!asBuilt && !revisits.length) return null;
  return (
    <span className="flex flex-wrap gap-x-2 text-label text-ink-faint">
      {asBuilt?.kind === "value" && <HyperLink href={asBuilt.value} className="hover:text-ink hover:underline">as-built</HyperLink>}
      {revisits.map((v, i) => (
        <span key={i}>
          revisits{" "}
          <HyperLink href={v.value} className="hover:text-ink hover:underline">{(v.element.textContent ?? "").trim()}</HyperLink>
        </span>
      ))}
    </span>
  );
}

register("plan", { id: "row", label: "row", component: PlanRow });

/** A record list page's own item: its rows, each by its own renderer, with no box or gutter
 * around them (ripstop); the column's title says what the list is. */
function ListPage({ item }: RendererProps) {
  // In the order kept for this list, if one is (chambord); else as the record has it.
  const list = listKey(usePageContext().path);
  const [kept] = useSort(list);
  const rows = sortRows(item.values.filter((v): v is Extract<Value, { kind: "item" }> => v.kind === "item"), (v) => v.item, list, kept);
  if (!rows.length) return <p className="text-detail text-ink-faint">Nothing here yet.</p>;
  return (
    <div className="text-detail">
      {/* Keyed by what each row is, so a re-sort moves the rows, the cursor with them, and the preview
          still shows what the cursor is on. */}
      {rows.map((v, i) => <ItemView key={text(v.item, "url") ?? text(v.item, "name") ?? i} item={v.item} name={v.name} />)}
    </div>
  );
}

register("page:list", { id: "list", label: "rows", component: ListPage });

/** A guess, one line: its title, its plan, and where it stands, in words (ripstop). */
function GuessRow({ item }: RendererProps) {
  const url = first(item, "url");
  const verdict = text(item, "verdict");
  const guessed = items(item, "event").find((e) => text(e, "kind") === "guessed");
  return (
    <div {...asStop} className="flex flex-wrap items-baseline gap-x-3 border-b border-stone-100 py-1.5">
      {url?.kind === "value"
        ? <HyperLink href={url.value} className="font-medium text-sky-800 hover:underline">{text(item, "title")}</HyperLink>
        : <span className="font-medium">{text(item, "title")}</span>}
      <span className="text-label text-ink-faint">
        {text(item, "plan")}{guessed && text(guessed, "date") ? ` · ${text(guessed, "date")}` : ""}
      </span>
      <span className={`rounded px-1.5 text-label ${verdict ? "bg-ground-soft text-ink" : "border border-dashed border-ink-faint text-ink-soft"}`}>
        {verdict ?? "open"}
      </span>
    </div>
  );
}

register("guessStream", { id: "row", label: "row", component: GuessRow });

/** A published thing, or an adopted copy, one line: its title, its file, and its opening or where
 * it came from (ripstop). */
function ProductRow({ item, name }: RendererProps) {
  const url = first(item, "url");
  const from = first(item, "from");
  const commit = text(item, "commit");
  return (
    <div {...asStop} className="border-b border-stone-100 py-1.5">
      <div className="flex flex-wrap items-baseline gap-x-3">
        {url?.kind === "value"
          ? <HyperLink href={url.value} className="font-medium text-sky-800 hover:underline">{text(item, "title")}</HyperLink>
          : <span className="font-medium">{text(item, "title")}</span>}
        <code className="font-mono text-label text-ink-faint">{text(item, "file")}</code>
      </div>
      {(name === "published" || name === "guide") && text(item, "opening") && <p className="line-clamp-2 text-ink-soft">{text(item, "opening")}</p>}
      {name === "adopted" && (from || commit) && (
        <p className="text-label text-ink-faint">
          {from?.kind === "value" && <>from <HyperLink href={from.value} className="hover:underline">{(from.element.textContent ?? "").trim()}</HyperLink></>}
          {commit && <> at <code className="font-mono">{commit.slice(0, 7)}</code></>}
        </p>
      )}
    </div>
  );
}

register(["published", "adopted", "guide"], { id: "row", label: "row", component: ProductRow });

// a place, in a list (harrateen): a file, a symbol or a path, one line, a stop

function PlaceRow({ item }: RendererProps) {
  const url = first(item, "url");
  const name = text(item, "name") ?? "";
  const kind = text(item, "kind");
  // A file's row enhances it at the site's commit, so `z` works on it (mungo).
  const ctx = usePageContext();
  const home = useQuery({ ...pageQuery(ctx.site, ""), enabled: kind === "file" && !!ctx.local });
  const commit = home.data?.page.header ? text(home.data.page.header, "commit") : undefined;
  const count = text(item, "entryCount");
  // A path reads by its last part: the directory quiet, the name plain.
  const cut = kind === "file" ? name.lastIndexOf("/") + 1 : 0;
  const label = (
    <code className="font-mono">
      <span className="text-ink-faint">{name.slice(0, cut)}</span>
      <span className="text-ink">{name.slice(cut)}</span>
    </code>
  );
  return (
    <div {...asStop} className="group flex flex-wrap items-baseline gap-x-3 border-b border-stone-100 py-1">
      {url && url.kind === "value" ? <HyperLink href={url.value} className="hover:underline">{label}</HyperLink> : label}
      <span className="text-label text-ink-faint">
        {kind && kind !== "file" && <>{kind} · </>}
        {count && <>{count} {count === "1" ? "entry" : "entries"}</>}
      </span>
      {kind === "file" && commit && (
        <span className="opacity-0 group-hover:opacity-100 [.key-cursor_&]:opacity-100">
          <EnhanceButton target={{ file: name, commit }} />
        </span>
      )}
    </div>
  );
}

register("place", { id: "row", label: "row", component: PlaceRow });

// a plan, an as-built or the draft, as a page

const docFacts = ["name", "date", "added", "base", "head", "file", "asBuilt", "plan", "revisits", "revisitedBy", "notesSha256", "annotates", "cart"];
const docShown = ["title", "intro", "entry", "prompt", "annotation", ...docFacts];

/** The facts short enough to sit side by side; the rest are paths and links, a line each. */
const shortFacts = ["name", "date", "added", "base", "head"];

/** What a document says about itself: the short facts in a row, each under its label, then the
 * long ones in two aligned columns. Every fact is drawn; only where it sits differs. */
function Facts({ item }: { item: Item }) {
  const facts = docFacts.flatMap((name) => all(item, name).map((v) => ({ name, v })));
  const short = facts.filter((f) => shortFacts.includes(f.name));
  const long = facts.filter((f) => !shortFacts.includes(f.name));
  const label = "font-mono text-label text-ink-faint";
  const value = ({ name, v }: { name: string; v: Value }) =>
    v.kind === "value" ? <ValueView value={v} label={name} /> : <ItemView name={name} item={v.item} />;
  return (
    <div className="space-y-3 border-y border-stone-200 py-3 text-detail [&_a]:text-sky-800 [&_a:hover]:underline">
      {short.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          {short.map((f, i) => (
            <div key={i}>
              <dt className={label}>{f.name}</dt>
              <dd>{value(f)}</dd>
            </div>
          ))}
        </dl>
      )}
      {long.length > 0 && (
        <dl className="grid grid-cols-[max-content_1fr] items-baseline gap-x-4 gap-y-1">
          {long.map((f, i) => (
            <div key={i} className="contents">
              <dt className={label}>{f.name}</dt>
              <dd className="min-w-0 break-words">{value(f)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** A plan's or a draft's body, in document order: entries, the prompts after them, the notes quoting them. */
export function bodyOf(item: Item): Extract<Value, { kind: "item" }>[] {
  return item.values.filter((v): v is Extract<Value, { kind: "item" }> =>
    v.kind === "item" && ["entry", "prompt", "annotation"].includes(v.name)
  );
}

/** One part of the body: an entry, or prompts and notes, with an entry's own actions. */
export function BodyPart({ v }: { v: Extract<Value, { kind: "item" }> }) {
  return (
    <div className="space-y-1" {...stopIf(v.name === "entry")}>
      <ItemView name={v.name} item={v.item} />
      {v.name === "entry" && (
        <div className="flex flex-wrap items-start gap-2">
          <NoteAction entry={v.item} />
          <LensAction entry={v.item} />
          <CopyAction entry={v.item} />
        </div>
      )}
    </div>
  );
}

/**
 * A document as a whole, never its entries (drugget): its facts, its intro in full,
 * the acts on the whole, and the prompts and notes that come before any entry.
 */
export function DocWhole({ item }: { item: Item }) {
  const body = bodyOf(item);
  const first = body.findIndex((v) => v.name === "entry");
  const before = first < 0 ? body : body.slice(0, first);
  return (
    <article className="space-y-4">
      <h1 className="text-heading font-semibold"><Rich item={item} name="title" as="span" /></h1>
      <Facts item={item} />
      <div className="flex flex-wrap gap-2" data-page-actions>
        <NoteAction />
        <CopyAction label="copy for agent (the whole draft)" />
      </div>
      <Rich item={item} name="intro" className="reading" />
      {before.length > 0 && <div className="space-y-3">{before.map((v, i) => <BodyPart key={i} v={v} />)}</div>}
    </article>
  );
}

function PlanPage({ item }: RendererProps) {
  const body = bodyOf(item);
  return (
    <article className="space-y-4">
      <header className="max-w-4xl space-y-4">
        <h1 className="text-title font-semibold"><Rich item={item} name="title" as="span" /></h1>
        <Facts item={item} />
        <Rich item={item} name="intro" className="reading" />
        <div className="flex flex-wrap gap-2" data-page-actions>
          <NoteAction />
          <LensAction />
          <CopyAction label="copy for agent (whole plan)" />
        </div>
      </header>
      {/* In document order: a prompt follows its entry, a note the entry it quotes. */}
      <div className="max-w-4xl space-y-3">
        {body.map((v, i) => <BodyPart key={i} v={v} />)}
      </div>
      <Leftovers item={item} shown={docShown} />
    </article>
  );
}

register(["page:plan", "page:asBuilt", "page:draft"], { id: "document", label: "document", component: PlanPage });

// provenance

function Provenance({ item }: RendererProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-label text-ink-faint">
      <span>{text(item, "repository")}</span>
      {text(item, "file") && <code className="font-mono">{text(item, "file")}</code>}
      {text(item, "commit") && <code className="font-mono" title={text(item, "commit")}>@ {text(item, "commit")?.slice(0, 7)}</code>}
      {text(item, "readAt") && <span>read at {text(item, "readAt")}</span>}
      {text(item, "served") && <span className="rounded bg-amber-100 px-1 text-amber-800">{text(item, "served")}</span>}
    </div>
  );
}

register("(header)", { id: "line", label: "one line", component: Provenance });
