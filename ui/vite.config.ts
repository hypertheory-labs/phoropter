import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The workshop is served at /s/ by phoropter's binary, from the build in dist/
// (serge). In development, Vite serves /s/ with hot reload and passes everything
// else (the record, /api/) to a phoropter running in this working tree: start
// `phoropter` first, then `deno task dev`, and open Vite's address. PHOROPTER
// says where phoropter is when it isn't the default port.
const phoropter = Deno.env.get("PHOROPTER") ?? "http://127.0.0.1:4173";

// The page Vite serves carries the token and theme phoropter would have put on it,
// read from phoropter's own /s/ page, so the dev page can call the workshop.
function fromPhoropter(): Plugin {
  return {
    name: "phoropter-workshop-page",
    apply: "serve",
    async transformIndexHtml(html) {
      try {
        const page = await (await fetch(`${phoropter}/s/`)).text();
        const meta = page.match(/<meta name="phoropter-workshop"[^>]*>/)?.[0] ?? "";
        const theme = page.match(/<html[^>]*data-theme="([^"]*)"/)?.[1] ?? "system";
        return html.replace("<head>", `<head>\n    ${meta}`).replace(/<html\b([^>]*)>/, `<html$1 data-theme="${theme}">`);
      } catch {
        throw new Error(`nothing answers at ${phoropter}: start phoropter in this repository, or set PHOROPTER to its address`);
      }
    },
  };
}

// The build's asset addresses are relative (aerophane), so the same build serves the workshop at /s/
// and a built site's reader at s/ under any path; each page's <base> says where s/ is.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "./" : "/s/",
  plugins: [fromPhoropter(), react(), tailwindcss()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: false,
    // Everything that isn't the workshop's own page goes to phoropter.
    proxy: { "^/(?!s(/|$))": { target: phoropter, changeOrigin: false } },
  },
}));
