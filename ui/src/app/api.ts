import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Settings, SitesBody } from "../wire/types.ts";
import { type Page, parsePage } from "../substrate/page.ts";
import { prefix, reading } from "./reader.ts";

export type { SitesBody, Settings };

/** The last sites list, so a page on a bookmarked site can find its address. */
let sites: SitesBody | undefined;

export const sitesQuery = queryOptions({
  queryKey: ["sites"],
  queryFn: async (): Promise<SitesBody> => {
    // The reader has no other sites: it reads only its own.
    if (reading) return (sites = { sites: [], repo: "" });
    const res = await fetch("/api/sites");
    if (!res.ok) throw new Error(await res.text());
    sites = await res.json();
    return sites!;
  },
});

export interface Fetched {
  status: number;
  page: Page;
  /** Where the page really came from. */
  upstream: string;
}

/** A page's address: the record served here, at its own path (serge), or a
 * bookmarked site, which the browser reads itself, since phoropter's server never
 * fetches. A host that doesn't allow that can't be read here. */
async function pageURL(site: string, path: string): Promise<string> {
  if (isRemote(path)) return path;
  if (site === "local") return `${prefix}/${path}`;
  sites ??= await (await fetch("/api/sites")).json();
  const found = sites?.sites.find((s) => s.id === site);
  if (!found) throw Object.assign(new Error(`No site "${site}".`), { status: 404 });
  return new URL(path, found.url).href;
}

/** A page of another repository's published site, at its full address (bunting). */
export const isRemote = (path: string) => /^https?:\/\//.test(path);

/** A remote site's root, from a page's `profile` link, which every phoropter page has. */
export function remoteRoot(fetched: Fetched): string | undefined {
  const profile = fetched.page.doc.querySelector('link[rel~="profile"]')?.getAttribute("href");
  if (!profile) return undefined;
  const url = new URL(profile, fetched.upstream).href;
  return url.endsWith("/profile/") ? url.slice(0, -"profile/".length) : undefined;
}

export const pageQuery = (site: string, path: string) =>
  queryOptions({
    // A remote page isn't the local site's: the local site's writes don't refetch it.
    queryKey: ["page", isRemote(path) ? "remote" : site, path],
    queryFn: async (): Promise<Fetched> => {
      // A built site never has the draft (aerophane), so the reader doesn't ask for it.
      if (reading && site === "local" && path === "draft/") throw Object.assign(new Error("A built site has no draft."), { status: 404 });
      const url = await pageURL(site, path);
      let res: Response;
      try {
        res = await fetch(url, { headers: { accept: "text/html" } });
      } catch (e) {
        throw Object.assign(
          new Error(`Couldn't read ${url}: ${(e as Error).message}. A published site is read by the browser, so its host has to allow it.`),
          { status: 502 },
        );
      }
      const type = res.headers.get("content-type") ?? "";
      if (!type.includes("html")) {
        throw Object.assign(new Error(`${res.status}: ${await res.text()}`), { status: res.status });
      }
      const html = await res.text();
      return {
        status: res.status,
        page: parsePage(html, new DOMParser()),
        upstream: res.url || new URL(url, location.href).href,
      };
    },
    // A parsed Document can't be compared structurally.
    structuralSharing: false,
  });

const settingsKey = ["settings"];

export function useSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: async (): Promise<Settings> => reading ? readerSettings() : (await fetch("/api/settings")).json(),
    staleTime: Infinity,
  });
}

/** The reader's settings (aerophane) live in the browser: there's no settings file to write. */
const readerSettingsKey = "phoropter-reader-settings";
function readerSettings(): Settings {
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(readerSettingsKey) ?? "{}");
    } catch {
      return {};
    }
  })();
  return { bookmarks: [], renderers: {}, ...saved };
}

/** Saves only what changed; the server merges it into the file as it is now. */
export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (changed: Partial<Settings>) => {
      if (reading) {
        const saved = { ...readerSettings(), ...changed };
        localStorage.setItem(readerSettingsKey, JSON.stringify(saved));
        return saved;
      }
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(changed),
      });
      if (!res.ok) throw new Error(await res.text());
      return (await res.json()) as Settings;
    },
    onMutate: (changed) =>
      client.setQueryData(settingsKey, (old: Settings | undefined) => (old ? { ...old, ...changed } : old)),
    onSuccess: (saved) => client.setQueryData(settingsKey, saved),
  });
}

/** Fetches what's on the screen again without reloading the app, so the cursor and an
 * open library stay (boucle): a webview has no reload of its own. */
export function useRefresh(): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ refetchType: "active" });
}

/** A POST to one of the app's own endpoints, its JSON back, or its error thrown. */
export async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error ?? `The server answered ${res.status}.`);
  return reply;
}
