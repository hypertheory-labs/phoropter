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

/** The addresses: home, gathering and its lists, an old face, a plan's entry, a file, the guide. */
async function addresses(): Promise<[string, string][]> {
  const out: [string, string][] = [
    ["home", "/s/"],
    ["gathering", "/s/?face=gathering"],
    ["views", `/s/?face=gathering&${p("@views")}`],
    ["plans", `/s/?face=gathering&${p("plans/")}`],
    ["questions", `/s/?face=gathering&${p("@questions")}`],
    ["lenses", `/s/?face=gathering&${p("@lenses")}`],
    ["code", `/s/?face=gathering&${p("files/")}`],
    ["an old face address", "/s/?face=views"],
    ["the guide", "/s/guide/"],
  ];
  // A real plan and file from the record's own lists, so the trail goes three deep.
  const plans = await (await fetch(`${base}/plans/`)).text();
  const plan = /href="(?:\.\.\/)*(plans\/[^"/]+\/)"/.exec(plans)?.[1];
  const files = await (await fetch(`${base}/files/`)).text();
  const file = /href="(?:\.\.\/)*(files\/[^"]+\/)"/.exec(files)?.[1];
  if (plan) out.push(["a plan, three deep", `/s/?face=gathering&${p("plans/", plan, ...(file ? [file] : []))}`]);
  if (file) out.push(["a file page", `/s/${file}`]);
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
const stack = (page: Page): string[] => {
  const raw = new URL(page.url()).searchParams.get("p");
  return raw ? JSON.parse(raw) : [];
};

/** Gathering's categories by keys: into each by enter, and from each one deeper. Then, on a trail
 * three columns long, h and backspace break it, and 0 goes back to the start. */
async function walk(browser: Browser): Promise<string[]> {
  const fails: string[] = [];
  const categories = ["Views", "Plans", "Questions", "Lenses", "Code"];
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
      await page.keyboard.press("Enter");
      await settle(page);
      if (stack(page).length !== 2) fails.push(`${categories[i]}: the keys can't go deeper from its list (no stop, or nothing to follow)`);
    }
    if (errors.length) fails.push(`${categories[i]}: threw: ${errors.join(" | ")}`);
    await page.close();
  }
  // The trail's own keys, from Views: three columns deep, then h, backspace and 0.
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
console.log(fails.length ? "FAIL  the keys" : "ok    the keys: each list by enter, one deeper, h, backspace, 0");
for (const f of fails) console.log(`        ${f}`);
failed += fails.length;
await browser.close();
console.log(failed ? `${failed} failure(s).` : "Nothing threw, and the keys reach.");
Deno.exit(failed ? 1 : 0);
