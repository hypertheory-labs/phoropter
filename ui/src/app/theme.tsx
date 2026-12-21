// Dark mode (velveteen): system, light or dark, kept in settings. The palette is in
// index.css; this only puts the class on the page.

import { useEffect, useState } from "react";
import { type Settings, useSaveSettings, useSettings } from "./api.ts";
import { Icon } from "./Icon.tsx";

type Theme = NonNullable<Settings["theme"]>;
const order: Theme[] = ["system", "light", "dark"];
const media = () => matchMedia("(prefers-color-scheme: dark)");

export function ThemeToggle() {
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const theme: Theme = settings?.theme ?? "system";
  const [systemDark, setSystemDark] = useState(() => media().matches);

  useEffect(() => {
    const m = media();
    const changed = () => setSystemDark(m.matches);
    m.addEventListener("change", changed);
    return () => m.removeEventListener("change", changed);
  }, []);

  useEffect(() => {
    if (!settings) return;
    document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && systemDark));
  }, [settings, theme, systemDark]);

  if (!settings) return null;
  const next = order[(order.indexOf(theme) + 1) % order.length];
  return (
    <button
      type="button"
      onClick={() => save.mutate({ theme: next })}
      title={`Theme: ${theme}. Click for ${next}.`}
      className="mb-1 rounded px-2 py-0.5 text-xs text-stone-500 hover:bg-stone-200"
    >
      <Icon name={theme === "dark" ? "theme-dark" : theme === "light" ? "theme-light" : "theme-system"} className="mr-1" />
      {theme}
    </button>
  );
}
