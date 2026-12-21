// One way of showing an entry's code at HEAD (bengaline): read from the entry's own plan
// page, each anchor at code drawn by its generated view, as that page draws it, trace
// and all. Used under a lens's items; a view's `reaches` and the overlay later.

import { useQuery } from "@tanstack/react-query";
import { pageQuery } from "../app/api.ts";
import { sitePath, usePageContext } from "../app/links.tsx";
import { all, type Item, items, text } from "../microdata/microdata.ts";
import { ItemView } from "./registry.tsx";
import { ZoomFrom } from "../app/zoom.tsx";

/** An entry's anchors at code (they link a file's page), each with its view at HEAD. */
function codeViews(entry: Item): Item[] {
  return items(entry, "anchor")
    .filter((a) => all(a, "place").length > 0)
    .map((a) => {
      const views = items(a, "view");
      return views.find((v) => text(v, "role") === "generated") ?? views[views.length - 1];
    })
    .filter((v): v is Item => !!v);
}

/** The code an entry stands on, as it is now. Nothing when its anchors aren't at code. */
export function EntryCode({ href }: { href: string }) {
  const ctx = usePageContext();
  const [path, id] = sitePath(ctx, href).split("#");
  const page = useQuery({ ...pageQuery(ctx.site, path), enabled: !!id });
  const entry = page.data?.page.main ? items(page.data.page.main, "entry").find((e) => e.element.id === id) : undefined;
  if (!entry) return null;
  const views = codeViews(entry);
  if (!views.length) return null;
  return (
    <ZoomFrom.Provider value={`${path}#${id}`}>
      <div className="ml-4 space-y-1">
        {views.map((v, i) => <ItemView key={i} name="view" item={v} />)}
      </div>
    </ZoomFrom.Provider>
  );
}
