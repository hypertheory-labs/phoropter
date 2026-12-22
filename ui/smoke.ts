// The smoke check (crash): opens the workshop's main addresses in a headless Chrome against a
// running server, and fails if the console shows a thrown error. `deno task smoke <url>`.
// Whether something looks right is a person's to say; whether it crashes isn't.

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
  const plan = /itemprop="url" href="([^"]*plans\/[^"]+)"/.exec(plans)?.[1] ?? /href="(?:\.\.\/)*(plans\/[^"/]+\/)"/.exec(plans)?.[1];
  const files = await (await fetch(`${base}/files/`)).text();
  const file = /href="(?:\.\.\/)*(files\/[^"]+\/)"/.exec(files)?.[1];
  if (plan) {
    const rel = plan.replace(/^.*?(plans\/)/, "$1");
    out.push(["a plan, three deep", `/s/?face=gathering&${p("plans/", rel, ...(file ? [file] : []))}`]);
  }
  if (file) out.push(["a file page", `/s/${file}`]);
  return out;
}

const thrown = /TypeError|ReferenceError|RangeError|SyntaxError|Uncaught|Unhandled|Minified React error|is not a function|Cannot read prop/;

async function visit(chrome: string, url: string): Promise<string[]> {
  const cmd = new Deno.Command(chrome, {
    args: ["--headless", "--no-sandbox", "--disable-gpu", "--enable-logging=stderr", "--v=0", "--virtual-time-budget=6000", "--dump-dom", url],
    stdout: "null",
    stderr: "piped",
  });
  const { stderr } = await cmd.output();
  return new TextDecoder().decode(stderr).split("\n")
    .filter((l) => l.includes(":CONSOLE") && thrown.test(l) && !l.includes("Failed to load resource"))
    .map((l) => l.replace(/^.*:CONSOLE[^\]]*\] /, ""));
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
let failed = 0;
for (const [name, path] of await addresses()) {
  const errors = await visit(chrome, base + path);
  console.log(`${errors.length ? "FAIL" : "ok  "}  ${name}  ${path}`);
  for (const e of errors) console.log(`        ${e}`);
  if (errors.length) failed++;
}
console.log(failed ? `${failed} address(es) threw.` : "Nothing threw.");
Deno.exit(failed ? 1 : 0);
