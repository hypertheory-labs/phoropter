// Renderers are registered by the property an item sits under (cambric): `entry`,
// `anchor`, `view`… Items have no itemtype, so that name is the key. Each name can have
// several; the one chosen is remembered in settings. The page's own item is keyed
// `page:<kind>`, and the header's `(header)`, as the profile writes it.

import { type ComponentType, createContext } from "react";
import type { Item } from "../microdata/microdata.ts";
import { useSaveSettings, useSettings } from "../app/api.ts";

export interface RendererProps {
  item: Item;
  /** The property name the item sits under. */
  name: string;
}

export interface Renderer {
  id: string;
  label: string;
  component: ComponentType<RendererProps>;
}

const registry = new Map<string, Renderer[]>();
let fallback: Renderer | undefined;

export function register(names: string | string[], renderer: Renderer) {
  for (const name of [names].flat()) registry.set(name, [...(registry.get(name) ?? []), renderer]);
}

/** The renderer for anything with none of its own: every property, as it is. */
export function registerFallback(renderer: Renderer) {
  fallback = renderer;
}

export function renderersFor(name: string): Renderer[] {
  return [...(registry.get(name) ?? []), ...(fallback ? [fallback] : [])];
}

/** Anchors are `j`/`k` stops of their own here (a lens item's panel): the code under an
    entry is reached a step at a time, and `enter` enhances it. */
export const AnchorStops = createContext(false);

export function ItemView({ item, name }: RendererProps) {
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const options = renderersFor(name);
  const chosen = options.find((r) => r.id === settings?.renderers[name]) ?? options[0];
  if (!chosen) return null;
  const Component = chosen.component;
  const id = item.element.getAttribute("id") ?? undefined;
  return (
    <div id={id} className="relative scroll-mt-16" data-item data-prop={name}>
      {options.length > 1 && settings && (
        <select
          aria-label={`Renderer for ${name}`}
          title={`How to draw "${name}"`}
          className="renderer-switch absolute -top-2 right-0 z-10 rounded border border-stone-300 bg-white px-1 text-[10px] text-stone-500"
          value={chosen.id}
          onChange={(e) =>
            save.mutate({ renderers: { ...settings.renderers, [name]: e.target.value } })}
        >
          {options.map((r) => <option key={r.id} value={r.id}>{name}: {r.label}</option>)}
        </select>
      )}
      <Component item={item} name={name} />
    </div>
  );
}
