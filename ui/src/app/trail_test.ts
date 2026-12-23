import { assertEquals } from "jsr:@std/assert@^1";
import { code, type Step, trailText } from "./trail.ts";

// wincey: the trail is copied root first, a reference per column, joined by what links them.

const step = (side: Step["side"], label: string, ref: string): Step => ({ side, label, reference: () => Promise.resolve(ref) });

Deno.test("a trail alternates entries and places, joined by anchors and anchored there", async () => {
  const text = await trailText("Draft: Tacos", [
    step("entry", "Decision: Tuesday is taco day", "drafts/plan.draft.md › Tuesday is taco day"),
    step("place", "File: internal/site/render.go", "internal/site/render.go"),
    step("entry", "Chose: No rel", "plans/2026-11-19-sateen.as-built.md › The welcome's link has no `rel`"),
  ], "http://x/s/?p=1");
  assertEquals(text, [
    "A trail through the record, from Draft: Tacos:",
    "1. Decision `drafts/plan.draft.md › Tuesday is taco day`",
    "2. anchors `internal/site/render.go`",
    "3. anchored there: Chose `` plans/2026-11-19-sateen.as-built.md › The welcome's link has no `rel` ``",
    "Reopen: http://x/s/?p=1",
  ].join("\n"));
});

Deno.test("a step whose reference fails is written by its label", async () => {
  const failing: Step = { side: "entry", label: "Guess: Gone", reference: () => Promise.reject(new Error("no")) };
  const text = await trailText("Session: s", [failing], "");
  assertEquals(text.split("\n")[1], "1. Guess `Guess: Gone`");
});

Deno.test("the root names its file when it has one (grisaille)", async () => {
  const text = await trailText("Session: Loose ends", [step("place", "File: a.go", "a.go")], "", "drafts/lenses/loose-ends.md");
  assertEquals(text.split("\n")[0], "A trail through the record, from Session: Loose ends (`drafts/lenses/loose-ends.md`):");
  assertEquals((await trailText("Gathering", [], "")).split("\n")[0], "A trail through the record, from Gathering:");
});

Deno.test("a backtick takes a double-backtick span", () => {
  assertEquals(code("a.go"), "`a.go`");
  assertEquals(code("x › has `rel`"), "`` x › has `rel` ``");
});

Deno.test("a column's kind comes from its path", async () => {
  const { stepOf } = await import("./trail.ts");
  const file = stepOf("files/internal/site/render.go/?from=draft%2F%23x", {});
  assertEquals([file.side, file.label, await file.reference()], ["place", "File: internal/site/render.go", "internal/site/render.go"]);
  const view = stepOf("snapshots/keyboard/", { title: "Four modes" });
  assertEquals([view.side, view.label, await view.reference()], ["other", "View: Four modes", "snapshots/keyboard.md"]);
  const asked: object[] = [];
  const plan = stepOf("plans/calico/as-built/", { title: "As built: calico" }, (b) => (asked.push(b), Promise.resolve("ok")));
  await plan.reference();
  assertEquals([plan.label, asked[0]], ["As built: calico", { kind: "planName", name: "calico", asBuilt: true }]);
});
