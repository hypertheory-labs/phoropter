import { createRootRoute, createRoute, createRouter, Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { PageView } from "./PageView.tsx";
import { KeysProvider } from "./keys.tsx";
import { prefix } from "./reader.ts";

// No bar at the top (tarpaulin): where you are, the faces, passing messages, the theme and the
// gear are all on the status line along the bottom, which the keys provider draws. The page
// keeps the room the status line takes.
function Shell() {
  return (
    <KeysProvider>
      <div className="min-h-screen bg-stone-50 pb-9 text-ink">
        <Outlet />
      </div>
    </KeysProvider>
  );
}

/** The record served here at /s/<path>: the workshop's view of the record's <path>. Since the
 * site tabs went (tarpaulin), the local site is the only one, and an old /s/local/… address is
 * the record's local/…, which isn't there. */
function SitePage() {
  // From the pathname, not the splat, so a trailing slash survives: relative links
  // on the page resolve against it.
  const pathname = useLocation({ select: (l) => l.pathname });
  const path = decodeURI(pathname.slice("/s/".length));
  return <PageView site="local" path={path} />;
}

const root = createRootRoute({ component: Shell });
const home = createRoute({ getParentRoute: () => root, path: "/", component: () => <Navigate to="/s/$" params={{ _splat: "" }} replace /> });
const page = createRoute({ getParentRoute: () => root, path: "/s/$", component: SitePage });

export const router = createRouter({
  routeTree: root.addChildren([home, page]),
  // A built site under a path (aerophane): its root, before s/.
  basepath: prefix || "/",
  trailingSlash: "preserve",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
