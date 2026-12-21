import { useIsFetching } from "@tanstack/react-query";
import { useRefresh } from "./api.ts";
import { Icon } from "./Icon.tsx";

/** The header's refresh, for the mouse (boucle). `space r` and `cmd+R` do the same. */
export function RefreshButton() {
  const refresh = useRefresh();
  const fetching = useIsFetching() > 0;
  return (
    <button
      type="button"
      onClick={refresh}
      title="Refresh (space r, ⌘R)"
      className="mb-1 rounded px-2 py-0.5 text-xs text-stone-500 hover:bg-stone-200"
    >
      <span className={`inline-block ${fetching ? "animate-spin" : ""}`}><Icon name="refresh" /></span> refresh
    </button>
  );
}
