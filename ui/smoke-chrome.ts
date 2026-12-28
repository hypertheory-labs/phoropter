// Where the smoke checks find a headless Chrome: shared by smoke.ts and smoke-reader.ts.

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
export async function findChrome(): Promise<string | undefined> {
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

