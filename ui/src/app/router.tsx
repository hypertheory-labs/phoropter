import { useQuery } from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Navigate,
  Outlet,
  useLocation,
  useParams,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageQuery, sitesQuery } from "./api.ts";
import { has, items } from "../microdata/microdata.ts";
import { PageView } from "./PageView.tsx";
import { ThemeToggle } from "./theme.tsx";
import { RefreshButton } from "./refresh.tsx";
import { KeysProvider } from "./keys.tsx";
import { FaceSwitch, NewLensButton, SiteLinks } from "../renderers/session.tsx";
import { Icon } from "./Icon.tsx";

/** A site tab remembers where it was, so switching tabs doesn't lose your place. */
const lastPath = new Map<string, string>();

function Shell() {
  const { data } = useQuery(sitesQuery);
  const pathname = useLocation({ select: (l) => l.pathname });
  const current = pathname.match(/^\/s\/([^/]+)\//)?.[1];
  const [, rerender] = useState(0);

  useEffect(() => {
    if (current) {
      lastPath.set(current, pathname.slice(`/s/${current}/`.length));
      rerender((n) => n + 1);
    }
  }, [current, pathname]);

  return (
    <KeysProvider>
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 flex items-end gap-1 border-b border-stone-300 bg-stone-100 px-2 pt-2">
        {/* phoropter's own site, as it serves it, in a tab of its own; the site's tab is home (Jeff). */}
        <a
          href={data?.sites.find((s) => s.id === current)?.url ?? data?.sites[0]?.url}
          target="_blank"
          rel="noreferrer"
          className="mr-2 pb-1.5 text-sm font-semibold text-stone-500 hover:text-stone-800"
          title="phoropter's own site, in a new tab"
        >
          phoropter <Icon name="external" />
        </a>
        {data?.sites.map((site) => (
          <Link
            key={site.id}
            to="/s/$site/$"
            // The tab you're on goes home; another tab goes back to where you left it.
            params={{ site: site.id, _splat: site.id === current ? "" : lastPath.get(site.id) ?? "" }}
            title={site.url}
            className={`rounded-t border border-b-0 px-3 py-1 text-sm ${
              site.id === current
                ? "border-stone-300 bg-stone-50 font-medium"
                : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            {site.title}
            {site.local && <span className="ml-1 text-xs text-amber-700">local</span>}
          </Link>
        ))}
        {data?.sites.some((s) => s.local) && <DraftTab />}
        {data?.localProblem && (
          <span className="pb-1.5 text-xs text-rose-700" title={data.repo}>
            No site for {data.repo}: {data.localProblem}. Run <code>phoropter</code> there.
          </span>
        )}
        <span className="ml-auto flex items-baseline gap-3">
          {current && data?.sites.find((s) => s.id === current)?.local && <FaceSwitch />}
          {current && <SiteLinks site={current} />}
          {current && data?.sites.find((s) => s.id === current)?.local && <NewLensButton />}
          <RefreshButton />
          <ThemeToggle />
          {/* The icons are borrowed, and their credit goes wherever they ship (serge). */}
          <a href="/s/credits" target="_blank" rel="noreferrer" className="pb-1.5 text-xs text-stone-500 hover:text-stone-800" title="who drew the icons, and their licence">
            credits
          </a>
        </span>
      </header>
      <Outlet />
    </div>
    </KeysProvider>
  );
}

/** The draft, when there is one, and how many of its prompts have no answer (flannel). */
function DraftTab() {
  const { data } = useQuery({ ...pageQuery("local", "draft/"), retry: false });
  if (!data || data.status >= 400 || data.page.kind !== "draft" || !data.page.main) return null;
  const open = items(data.page.main, "prompt").filter((p) => !has(p, "answer")).length;
  return (
    <Link
      to="/s/$site/$"
      params={{ site: "local", _splat: "" }}
      search={{}}
      className="mb-1 ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900 hover:bg-amber-200"
      title="The draft, and its prompts with no answer yet"
    >
      draft{open > 0 ? ` · ${open} open` : ""}
    </Link>
  );
}

function Home() {
  const { data, error } = useQuery(sitesQuery);
  if (error) return <p className="p-6 text-rose-700">{String(error.message)}</p>;
  if (!data) return null;
  const first = data.sites[0];
  if (!first) return <p className="p-6">No sites: nothing served here, and no bookmarks.</p>;
  return <Navigate to="/s/$site/$" params={{ site: first.id, _splat: "" }} replace />;
}

function SitePage() {
  const { site } = useParams({ from: "/s/$site/$" });
  // From the pathname, not the splat, so a trailing slash survives: relative links
  // on the page resolve against it.
  const pathname = useLocation({ select: (l) => l.pathname });
  const path = decodeURI(pathname.slice(`/s/${site}/`.length));
  return <PageView site={site} path={path} />;
}

const root = createRootRoute({ component: Shell });
const home = createRoute({ getParentRoute: () => root, path: "/", component: Home });
// The workshop's own address, now that phoropter serves it at /s/ (serge): home too.
const workshopHome = createRoute({ getParentRoute: () => root, path: "/s", component: Home });
const page = createRoute({ getParentRoute: () => root, path: "/s/$site/$", component: SitePage });

export const router = createRouter({
  routeTree: root.addChildren([home, workshopHome, page]),
  trailingSlash: "preserve",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
