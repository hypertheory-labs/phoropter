// The smoke check (crash, grogram): against a running server, drives a headless Chrome with
// Playwright's library. It loads the workshop's main addresses and fails on a thrown error, then
// walks the trail by keys and fails where the keys can't go. `deno task smoke <url>`.
// Whether something looks right is a person's to say; whether it crashes, or the keys reach,
// isn't.

import { type Browser, chromium, type Page } from "npm:playwright-core@1.49";

const base = (Deno.args[0] ?? Deno.env.get("PHOROPTER_URL") ?? "http://localhost:4173").replace(/\/$/, "");

async function exists(path: string): Promise<boolean> {
  try {
    return (await Deno.stat(path)).isFile;
  } catch {
    return false;
  }
}

async function which(name: string): Promise<string | undefined> {
  for (const dir of (Deno.env.get("PATH") ?? "").split(":")) {
    if (dir && await exists(`${dir}/${name}`)) return `${dir}/${name}`;
  }
}

/** PHOROPTER_CHROME, else the newest headless shell Playwright left, else chromium or chrome. */
async function findChrome(): Promise<string | undefined> {
  const set = Deno.env.get("PHOROPTER_CHROME");
  if (set) return set;
  const cache = `${Deno.env.get("HOME")}/.cache/ms-playwright`;
  const shells: string[] = [];
  try {
    for await (const e of Deno.readDir(cache)) if (e.name.startsWith("chromium_headless_shell-")) shells.push(e.name);
  } catch { /* no cache */ }
  shells.sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const s of shells) {
    for (const dir of ["chrome-headless-shell-linux64", "chrome-headless-shell-mac-arm64", "chrome-headless-shell-mac-x64"]) {
      const p = `${cache}/${s}/${dir}/chrome-headless-shell`;
      if (await exists(p)) return p;
    }
  }
  return await which("chromium") ?? await which("chromium-browser") ?? await which("google-chrome");
}

const p = (...paths: string[]) => `p=${encodeURIComponent(JSON.stringify(paths))}`;

/** The addresses: home, gathering and its lists, an old face, a plan's entry, a file, the guide, about. */
async function addresses(): Promise<[string, string][]> {
  const out: [string, string][] = [
    ["home", "/s/"],
    ["gathering", "/s/?face=gathering"],
    ["views", `/s/?face=gathering&${p("@views")}`],
    ["plans", `/s/?face=gathering&${p("plans/")}`],
    ["questions", `/s/?face=gathering&${p("@questions")}`],
    ["lenses", `/s/?face=gathering&${p("@lenses")}`],
    ["code", `/s/?face=gathering&${p("files/")}`],
    ["remotes", `/s/?face=gathering&${p("@remotes")}`],
    ["an old search address", `/s/?face=gathering&${p("@search?q=plan", "plans/")}`],
    ["an old face address", "/s/?face=views"],
    ["the guide", "/s/guide/"],
    ["what phoropter is", "/s/about/"],
  ];
  // A real plan and file from the record's own lists, so the trail goes three deep.
  const plans = await (await fetch(`${base}/plans/`)).text();
  const plan = /href="(?:\.\.\/)*(plans\/[^"/]+\/)"/.exec(plans)?.[1];
  const files = await (await fetch(`${base}/files/`)).text();
  const file = /href="(?:\.\.\/)*(files\/[^"]+\/)"/.exec(files)?.[1];
  if (plan) out.push(["a plan, three deep", `/s/?face=gathering&${p("plans/", plan, ...(file ? [file] : []))}`]);
  if (file) out.push(["a file page", `/s/${file}`]);
  // A doc, from the list of docs (kasuri), as the trail reaches it, its passages stops.
  const docs = await fetch(`${base}/docs/`);
  const listed = docs.ok ? await docs.text() : "";
  const doc = /rel="item" itemprop="url" href="(?:\.\.\/)*(docs\/[^"]+\/)"/.exec(listed)?.[1] ??
    /rel="item" itemprop="url" href="(?:\.\.\/)*(guides\/[^"]+\/)"/.exec(listed)?.[1];
  if (doc) out.push(["a doc, passage by passage", `/s/?face=gathering&${p("docs/", doc)}`]);
  if (doc) out.push(["a doc read alone, in one pane", `/s/${doc}`]);
  return out;
}

/** A page that collects what's thrown: page errors, and the console errors React's boundary
 * logs. A resource that answers 404 (the draft, when none is up) isn't a crash. */
async function watched(browser: Browser): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text());
  });
  return { page, errors };
}

const settle = (page: Page) => page.waitForTimeout(700);
/** Lists the walk found empty, said as skipped rather than passed. */
const emptyLists: string[] = [];
const stack = (page: Page): string[] => {
  const raw = new URL(page.url()).searchParams.get("p");
  return raw ? JSON.parse(raw) : [];
};

/** Gathering's categories by keys: into each by enter, and from each one deeper. Then, on a trail
 * three columns long, h and backspace break it, and 0 goes back to the start. */
async function walk(browser: Browser): Promise<string[]> {
  const fails: string[] = [];
  const categories = ["Docs", "Views", "Plans", "Questions", "Lenses", "Code"];
  for (let i = 0; i < categories.length; i++) {
    const { page, errors } = await watched(browser);
    await page.goto(`${base}/s/?face=gathering`);
    await page.waitForSelector("[data-panel='0'] [data-entry-block]");
    await settle(page);
    for (let j = 0; j < i; j++) await page.keyboard.press("j");
    await page.keyboard.press("Enter");
    await settle(page);
    const first = stack(page);
    if (first.length !== 1) fails.push(`${categories[i]}: enter on its row didn't open it (trail ${JSON.stringify(first)})`);
    else {
      await page.waitForTimeout(800);
      // An empty list (a repository with no lenses yet) has nothing to go deeper into.
      const rows = await page.$$("[data-panel='1'] [data-entry-block]");
      await page.keyboard.press("Enter");
      await settle(page);
      if (!rows.length) emptyLists.push(categories[i]);
      else if (stack(page).length !== 2) fails.push(`${categories[i]}: the keys can't go deeper from its list (no stop, or nothing to follow)`);
    }
    if (errors.length) fails.push(`${categories[i]}: threw: ${errors.join(" | ")}`);
    await page.close();
  }
  // The trail's own keys, from the first category: three columns deep, then h, backspace and 0.
  const { page, errors } = await watched(browser);
  await page.goto(`${base}/s/?face=gathering`);
  await page.waitForSelector("[data-panel='0'] [data-entry-block]");
  await settle(page);
  await page.keyboard.press("Enter");
  await settle(page);
  await page.keyboard.press("Enter");
  await settle(page);
  const deep = stack(page);
  if (deep.length === 2) {
    // $ (broadcloth): from the root, to the last column.
    await page.keyboard.press("h");
    await page.keyboard.press("h");
    await page.keyboard.press("$");
    await settle(page);
    const at = await page.$eval("[data-panel-current]", (el) => el.getAttribute("data-panel")).catch(() => null);
    if (at !== String(deep.length)) fails.push(`$: should go to the last column (current ${at}, trail ${JSON.stringify(stack(page))})`);
    await page.keyboard.press("h");
    await page.keyboard.press("Backspace");
    await settle(page);
    if (stack(page).length !== 1) fails.push(`backspace further back: the trail should break there (trail ${JSON.stringify(stack(page))})`);
    await page.keyboard.press("Enter");
    await settle(page);
    await page.keyboard.press("0");
    await settle(page);
    if (stack(page).length !== 1) fails.push(`0: should go back to the first two columns (trail ${JSON.stringify(stack(page))})`);
  } else fails.push(`the trail's keys: couldn't get two deep from Views (trail ${JSON.stringify(deep)})`);
  if (errors.length) fails.push(`the trail's keys: threw: ${errors.join(" | ")}`);
  await page.close();
  return fails;
}

const visible = (page: Page, within: string) =>
  page.$$eval(`${within} [data-entry-block]`, (bs) => bs.filter((b) => !b.closest("[hidden]")).length);

/** Finding and glancing (tobine): the preview follows the cursor and l steps in; / filters a
 * list and esc clears it; / elsewhere opens a search whose results preview. Then home's doors
 * (deferred since solid-ground), when home is the doors: no focus and no draft. */
async function find(browser: Browser): Promise<{ fails: string[]; skipped: string[]; walked: string[] }> {
  const fails: string[] = [];
  const skipped: string[] = [];
  const walked: string[] = [];
  const { page, errors } = await watched(browser);
  await page.goto(`${base}/s/?face=gathering`);
  await page.waitForSelector("[data-panel='0'] [data-entry-block]");
  await settle(page);
  await page.keyboard.press("j");
  await settle(page);
  if (!(await page.$("[data-panel-preview]"))) fails.push("preview: moving the cursor in the last column previewed nothing");
  await page.keyboard.press("l");
  await settle(page);
  if (stack(page).length !== 1) fails.push(`preview: l didn't step into it (trail ${JSON.stringify(stack(page))})`);

  await page.goto(`${base}/s/?face=gathering&${p("@questions")}`);
  await page.waitForSelector("[data-panel='1'] [data-entry-block]").catch(() => {});
  await settle(page);
  const all = await visible(page, "[data-panel='1']");
  const word = ((await page.$eval("[data-panel='1'] [data-entry-block]", (b) => b.textContent ?? "").catch(() => "")).match(/[a-z]{5,}/i) ?? [""])[0];
  await page.keyboard.press("/");
  await page.keyboard.type(word);
  await settle(page);
  const some = await visible(page, "[data-panel='1']");
  if (!(some > 0 && some <= all)) fails.push(`/ in a list: "${word}" showed ${some} of ${all}`);
  await page.keyboard.press("Escape");
  await settle(page);
  if ((await visible(page, "[data-panel='1']")) !== all) fails.push("/ in a list: esc didn't clear the filter");

  await page.goto(`${base}/s/?face=gathering`);
  await page.waitForSelector("[data-panel='0'] [data-entry-block]");
  await settle(page);
  // `/` away from a list: the palette, in its filter; what it opens goes on the trail's end (gazar).
  const before = stack(page).length;
  await page.keyboard.press("/");
  await settle(page);
  const typing = await page.evaluate(() => !!document.activeElement?.closest("[data-library]") && document.activeElement?.tagName === "INPUT");
  if (!typing) fails.push("/ away from a list: the palette didn't open ready to type");
  await page.keyboard.type("plan");
  await page.waitForTimeout(3000);
  await page.keyboard.press("Enter");
  await settle(page);
  if (await page.$("[data-library]")) fails.push("the palette: enter on a result didn't close it");
  if (stack(page).length !== before + 1) fails.push(`the palette: its pick didn't go on the end of the trail (trail ${JSON.stringify(stack(page))})`);
  // Down a lens whole by j, the preview never holds the trail again (an enhance link read as a page
  // drew the session inside its own preview, without end).
  await page.goto(`${base}/s/?face=gathering&${p("@lenses")}`);
  await settle(page);
  const lens = await page.$eval("[data-panel='1'] a[href*='/lenses/'], [data-panel='1'] [data-opens^='lenses/']", (a) => a.getAttribute("data-opens") ?? (a.getAttribute("href") ?? "").replace(/^\/s\//, "")).catch(() => undefined);
  if (lens) {
    await page.goto(`${base}/s/?face=gathering&${p("@lenses", lens)}`);
    await settle(page);
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("j");
      await page.waitForTimeout(120);
      if (await page.$("[data-panel-preview] [data-panel], [data-panel-preview] [data-panel-preview]")) {
        fails.push(`a lens whole: the preview held another column at stop ${i + 1}`);
        break;
      }
    }
  } else skipped.push("a lens whole: no lenses here to walk");
  if (errors.length) fails.push(`finding: threw: ${errors.join(" | ")}`);
  await page.close();

  const doors = await watched(browser);
  await doors.page.goto(`${base}/s/`);
  await doors.page.waitForLoadState("networkidle").catch(() => {});
  await settle(doors.page);
  if (await doors.page.$("[data-door]")) {
    const d = doors.page;
    const chosen = () => d.$eval("[data-door][aria-selected='true']", (t) => t.getAttribute("data-door"));
    const cursorIn = (n: number) => d.$eval(`#behind-${n}`, (b) => !!b.querySelector(".key-cursor"));
    // Up to the first and stop there, then along to the last, each shown beside (tussah: a column).
    // mantua: the docs door is first, and chosen when home opens.
    if ((await chosen()) !== "1") fails.push(`the doors: home opened on ${await chosen()}, not the docs`);
    for (const [key, want] of [["k", "1"], ["j", "2"], ["j", "3"], ["j", "4"], ["j", "4"]]) {
      await d.keyboard.press(key);
      if (want && (await chosen()) !== want) fails.push(`the doors: ${key} went to ${await chosen()}, not ${want}`);
    }
    // Into the places to start, back to the door, and in again by number.
    await d.keyboard.press("l");
    await settle(d);
    if (!(await cursorIn(4))) fails.push("the doors: l didn't go into the places to start");
    await d.keyboard.press("h");
    if ((await cursorIn(4)) || (await d.evaluate(() => document.activeElement?.getAttribute("data-door"))) !== "4") fails.push("the doors: h from inside didn't come back to the door");
    // What's typed is kept while looking at another choice, and no key is taken from the box.
    await d.keyboard.press("2");
    await settle(d);
    await d.keyboard.type("jkhl 123");
    await d.keyboard.press("Escape");
    await d.keyboard.press("l");
    await d.keyboard.press("h");
    const kept = await d.$eval("#behind-2 textarea", (t) => (t as HTMLTextAreaElement).value);
    if (kept !== "jkhl 123") fails.push(`the doors: the box kept "${kept}"`);
    await d.keyboard.press("4");
    await settle(d);
    await d.keyboard.press("Enter");
    await settle(d);
    if (!d.url().includes("face=gathering") || stack(d).length !== 1) fails.push(`the doors: enter on a place didn't open the trail there (${d.url()})`);
    // The docs: in, a doc read alone, and l explores it on the trail (mantua).
    await d.goto(`${base}/s/`);
    await settle(d);
    await d.keyboard.press("1");
    await settle(d);
    // An index's first item may link outside the site (software-center's links GitHub): a new tab.
    const outside = d.context().waitForEvent("page", { timeout: 1500 }).then((p) => p.close().then(() => true)).catch(() => false);
    await d.keyboard.press("Enter");
    await settle(d);
    const reading = new URL(d.url()).pathname;
    if (await outside) walked.push("the docs door: its first item links outside the site, and opened in a new tab");
    else if (!/^\/s\/(docs|guides|guide|about|published|phoropter)\//.test(reading)) fails.push(`the docs door: enter didn't open a doc to read (${d.url()})`);
    else if (/^\/s\/(docs|published)\//.test(reading)) {
      // In its own frame (lisere): the docs listed beside it, and none of the record's header.
      if (!(await d.$(".doc-frame [aria-label='the docs']"))) fails.push(`the docs door: a doc read alone has no frame with the docs beside it (${d.url()})`);
      if (await d.$(".doc-frame ~ * .provenance, header.provenance")) fails.push(`the docs door: a doc read alone still shows the record's header (${d.url()})`);
      await d.keyboard.press("l");
      await settle(d);
      if (!d.url().includes("face=gathering") || stack(d).length !== 2) fails.push(`the docs door: l didn't explore the doc on the trail (${d.url()})`);
    }
    walked.push("the doors: the docs first, j and k along, l in, h back, what's typed kept, a place opens the trail, a doc read alone in its own frame, and l explores it");
  } else skipped.push("the doors: home isn't the doors here (a focus or a draft is up)");
  // What phoropter is, on every site, has a diagram in it (toile).
  await doors.page.goto(`${base}/s/about/`);
  if (await doors.page.waitForSelector(".diagram svg text", { timeout: 10_000 }).catch(() => null)) walked.push("a diagram: drawn from its source");
  else fails.push("a diagram: about/ shows no drawing");
  if (doors.errors.length) fails.push(`the doors: threw: ${doors.errors.join(" | ")}`);
  await doors.page.close();
  return { fails, skipped, walked };
}

/** The way you came (perse): enter on a view's evidence that names a plan's entry puts the cursor
 * on that entry, and back a column, what was followed is marked. A page opened whole stays where
 * it was. */
async function arrive(browser: Browser): Promise<{ fails: string[]; skipped: string[] }> {
  const fails: string[] = [];
  const skipped: string[] = [];
  const { page, errors } = await watched(browser);
  const cursorIn = (panel: number) =>
    page.$eval(`[data-panel='${panel}']`, (el) => {
      const hash = decodeURIComponent(el.getAttribute("data-panel-path")?.split("#")[1] ?? "");
      const named = Array.from(el.querySelectorAll("[id]")).find((x) => x.id === hash)?.closest("[data-entry-block]");
      return { hash, on: !!named && named === el.querySelector(".key-cursor"), top: el.querySelector("[data-panel-scroll]")?.scrollTop ?? -1 };
    });
  await page.goto(`${base}/s/?face=gathering&${p("@views")}`);
  await page.waitForSelector("[data-panel='1'] [data-entry-block]").catch(() => {});
  await settle(page);
  if (!(await page.$("[data-panel='1'] [data-entry-block]"))) {
    await page.close();
    return { fails, skipped: ["arriving: no views here to arrive from"] };
  }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  const { top } = await cursorIn(2);
  if (top !== 0) fails.push(`arriving at a whole page: it scrolled to ${top} by itself`);
  // The last piece of evidence that names an entry, the furthest from a plan's first stop we can ask for.
  const link = (await page.$$("[data-panel='2'] [data-entry-block] a[href^='/s/plans/'][href*='#']")).at(-1);
  if (!link) skipped.push("arriving at an entry: the first view here names none");
  else {
    const at = await link.evaluate((a) => {
      const stops = Array.from(document.querySelectorAll("[data-panel='2'] [data-entry-block]"));
      return stops.indexOf(a.closest("[data-entry-block]")!);
    });
    // To the top first, so the count is from the first stop whatever the cursor landed on.
    for (let i = 0; i <= at; i++) await page.keyboard.press("k");
    const none = await page.$eval("[data-panel='2']", (el) => !el.querySelector(".key-cursor"));
    for (let i = 0; i < at + (none ? 1 : 0); i++) await page.keyboard.press("j");
    await settle(page);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2000);
    const arrived = await cursorIn(3).catch(() => undefined);
    if (!arrived?.hash) fails.push(`arriving at an entry: enter didn't open one (trail ${JSON.stringify(stack(page))})`);
    else if (!arrived.on) fails.push(`arriving at an entry: the cursor isn't on ${arrived.hash}`);
    await page.keyboard.press("h");
    await settle(page);
    for (const n of [0, 1, 2]) {
      const marks = await page.$$eval(`[data-panel='${n}'] [data-went]`, (m) => m.length);
      if (marks < 1) fails.push(`the way you came: column ${n + 1} doesn't mark what was followed`);
    }
    // A trail reloaded, then h: the cursor is on what was followed out of that column.
    await page.reload();
    await page.waitForTimeout(2500);
    await page.keyboard.press("h");
    await settle(page);
    if (!(await page.$("[data-panel='2'] .key-cursor [data-went], [data-panel='2'] .key-cursor[data-went]"))) fails.push("a trail reloaded, then h: the cursor isn't on what was followed");
  }
  if (errors.length) fails.push(`arriving: threw: ${errors.join(" | ")}`);
  await page.close();
  return { fails, skipped };
}

const chrome = await findChrome();
if (!chrome) {
  console.error("No headless Chrome here: set PHOROPTER_CHROME, or install Playwright's (npx playwright install chromium-headless-shell).");
  Deno.exit(2);
}
try {
  await fetch(`${base}/s/`);
} catch {
  console.error(`Nothing answers at ${base}: run phoropter there first.`);
  Deno.exit(2);
}
const browser = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
let failed = 0;
for (const [name, path] of await addresses()) {
  const { page, errors } = await watched(browser);
  await page.goto(base + path);
  await page.waitForLoadState("networkidle").catch(() => {});
  await settle(page);
  console.log(`${errors.length ? "FAIL" : "ok  "}  ${name}  ${path}`);
  for (const e of errors) console.log(`        ${e}`);
  if (errors.length) failed++;
  await page.close();
}
const fails = await walk(browser);
console.log(fails.length ? "FAIL  the keys" : "ok    the keys: each list by enter, one deeper, $ to the end, h, backspace, 0");
for (const f of fails) console.log(`        ${f}`);
for (const l of emptyLists) console.log(`skip  ${l}: the list is empty here, so nothing to go deeper into`);
failed += fails.length;
const found = await find(browser);
console.log(found.fails.length ? "FAIL  finding" : "ok    finding: the preview, l into it, / in a list and esc, / to the palette and its pick onto the trail");
for (const f of found.fails) console.log(`        ${f}`);
for (const w of found.walked) console.log(`ok    ${w}`);
for (const s of found.skipped) console.log(`skip  ${s}`);
failed += found.fails.length;
const came = await arrive(browser);
console.log(came.fails.length ? "FAIL  arriving" : "ok    arriving: a whole page stays put, an entry takes the cursor, and what was followed is marked");
for (const f of came.fails) console.log(`        ${f}`);
for (const s of came.skipped) console.log(`skip  ${s}`);
failed += came.fails.length;
await browser.close();
console.log(failed ? `${failed} failure(s).` : "Nothing threw, and the keys reach.");
Deno.exit(failed ? 1 : 0);
