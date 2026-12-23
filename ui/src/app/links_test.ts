import { assertEquals } from "jsr:@std/assert@^1";
import { resolveHref, sitePath } from "./links.tsx";

// bunting: on another repository's site, a link under its root is a column at its full address,
// and anything else is the web; on the local site, nothing changes.
const root = "https://example.github.io/them/";
const remote = { site: "local", path: `${root}plans/lawn/`, root };

Deno.test("a remote page's link on its own site is a column at its full address", () => {
  assertEquals(resolveHref(remote, "../../published/intent/"), { internal: true, href: `/s/${root}published/intent/` });
});

Deno.test("a remote page's link off its site is the web", () => {
  assertEquals(resolveHref(remote, "https://github.com/them"), { internal: false, href: "https://github.com/them" });
  assertEquals(resolveHref(remote, "https://example.github.io/others/"), { internal: false, href: "https://example.github.io/others/" });
});

Deno.test("a local page's links are as they were", () => {
  const local = { site: "local", path: "plans/lawn/" };
  assertEquals(resolveHref(local, "../../files/a.go/"), { internal: true, href: "/s/files/a.go/" });
  assertEquals(sitePath(local, "../gimlet/#x"), "plans/gimlet/#x");
});
