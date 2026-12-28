// The reader's smoke check (aerophane): builds a repository's site, serves it under a path with no
// fallback, as GitHub Pages does, and walks the docs' reader there in a headless Chrome. It fails on a
// thrown error, on any call to the workshop's endpoints, on a reader address that isn't a page, and
// where the walk can't go. `deno task smoke:reader [repository] [phoropter binary]`, from ui/.

import { chromium } from "npm:playwright-core@1.49";
import { findChrome } from "./smoke-chrome.ts";

const repo = Deno.args[0] ?? "..";
const binary = Deno.args[1] ?? new URL("../bin/phoropter", import.meta.url).pathname;
const out = await Deno.makeTempDir({ prefix: "phoropter-reader-" });
const built = await new Deno.Command(binary, { args: ["build", repo, "--out", out], stdout: "null", stderr: "piped" }).output();
if (!built.success) {
  console.log(`FAIL  build: ${new TextDecoder().decode(built.stderr)}`);
  Deno.exit(1);
}

// Under /<name>/, a missing file is a 404, never the client's page.
const name = "site";
const types: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", svg: "image/svg+xml" };
const server = Deno.serve({ port: 0, hostname: "127.0.0.1", onListen: () => {} }, async (req) => {
  let p = decodeURIComponent(new URL(req.url).pathname);
  if (!p.startsWith(`/${name}/`)) return new Response("not under the site's path", { status: 404 });
  p = p.slice(name.length + 1);
  if (p.endsWith("/")) p += "index.html";
  try {
    return new Response(await Deno.readFile(out + p), { headers: { "content-type": types[p.split(".").pop()!] ?? "application/octet-stream" } });
  } catch {
    return new Response("not found", { status: 404, headers: { "content-type": "text/plain" } });
  }
});
const base = `http://127.0.0.1:${server.addr.port}/${name}/`;

const chrome = await findChrome();
if (!chrome) {
  console.log("FAIL  no Chrome: set PHOROPTER_CHROME, or `npx playwright install chromium-headless-shell`");
  Deno.exit(1);
}
const browser = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const fails: string[] = [];
const walked: string[] = [];
page.on("pageerror", (e) => fails.push(`threw: ${e.message}`));
page.on("request", (r) => r.url().includes("/api/") && fails.push(`called the workshop: ${r.url()}`));
page.on("response", (r) => r.status() >= 400 && r.url().startsWith(base) && fails.push(`${r.status()}: ${r.url()}`));
const settle = () => page.waitForTimeout(800);
const at = () => new URL(page.url()).pathname.slice(name.length + 1);

// Without scripts, every reader page names the record page it draws, relative to itself.
const shell = await (await fetch(`${base}s/`)).text();
const canonical = shell.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
if (!canonical || !(await fetch(new URL(canonical, `${base}s/`))).ok) fails.push(`s/ names no record page that's there (${canonical})`);
else walked.push(`without scripts, s/ names its record page, ${new URL(canonical, `${base}s/`).pathname}`);

// Home: the docs, and the first by keys.
await page.goto(`${base}s/`);
await settle();
if (!(await page.$("[data-entry-block]"))) fails.push("home: no doc to go to");
// An item may link outside the site (software-center's first links GitHub): a new tab, and the next.
page.context().on("page", (p) => p.close());
for (let i = 0; i < 8 && at() === "/s/"; i++) {
  await page.keyboard.press("j");
  await page.keyboard.press("Enter");
  await settle();
}
if (!/^\/s\/.+/.test(at())) fails.push(`home: j and enter didn't open a doc (${page.url()})`);
else {
  walked.push(`home: j and enter opened ${at()}`);
  // The doc, in its frame, and the next by the pager; a reload there is a page of its own.
  const nav = await page.$(".doc-frame [aria-label='the docs']");
  if (!nav) walked.push("the doc has no docs' nav here (no docs/index.md)");
  if (await page.$("text=explore this doc")) fails.push("the doc offers to explore it, which is the workshop's");
  const next = page.locator("nav[aria-label='the doc before and after'] a").last();
  if (await next.count()) {
    const was = at();
    await next.click();
    await settle();
    if (at() === was) fails.push(`the pager didn't move from ${was}`);
    else {
      await page.reload();
      await settle();
      if (!(await page.$("article"))) fails.push(`a reload of ${at()} drew nothing`);
      else walked.push(`the pager, to ${at()}, and a reload there`);
    }
  }
  // Back home, and out to the record.
  await page.click("text=← home").catch(() => fails.push("no way home from a doc"));
  await settle();
  if (at() !== "/s/") fails.push(`home: ← home went to ${page.url()}`);
  await page.click("text=the record").catch(() => fails.push("no way to the record"));
  await settle();
  if (at() !== "/") fails.push(`the record: went to ${page.url()}`);
  else walked.push("home, and out to the record");
}

await browser.close();
await server.shutdown();
await Deno.remove(out, { recursive: true });
for (const w of walked) console.log(`ok    ${w}`);
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(fails.length ? `${fails.length} failure(s).` : "The reader reads, and calls nothing.");
Deno.exit(fails.length ? 1 : 0);
