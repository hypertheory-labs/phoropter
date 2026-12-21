// Icons: our own SVGs in src/icons/, named for what they mean, drawn as a CSS mask so an icon
// is a span that takes the text's colour (no innerHTML: the SafeHtml rule holds). A name with
// no file yet draws loud on purpose, so the holes are found by looking (lockram).
const files = import.meta.glob("../icons/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const urls: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.svg$/g, ""), url]),
);

export function Icon({ name, className = "", size = "1.1em" }: { name: string; className?: string; size?: string }) {
  const url = urls[name];
  if (!url) {
    return (
      <span
        aria-hidden
        title={`no icon yet: src/icons/${name}.svg`}
        data-icon-missing={name}
        style={{ width: size, height: size }}
        className={`inline-block shrink-0 animate-pulse rounded-sm border-2 border-dashed border-lime-400 bg-fuchsia-600 align-[-0.2em] ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      data-icon={name}
      className={`inline-block shrink-0 bg-current align-[-0.2em] ${className}`}
      style={{ width: size, height: size, maskImage: `url("${url}")`, maskSize: "100% 100%", maskRepeat: "no-repeat", WebkitMaskImage: `url("${url}")` }}
    />
  );
}
