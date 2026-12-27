import { fenced, highlight, highlightAs, languageOf, type Look } from "./highlight.tsx";

const eq = (a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} isn't ${JSON.stringify(b)}`);
};
const joined = (code: string, file: string) => highlight(code, file).map((l) => l.map((p) => p.text).join("")).join("\n");
const look = (code: string, file: string, part: string): Look | undefined | "missing" => {
  const p = highlight(code, file).flat().find((p) => p.text.includes(part));
  return p ? p.look : "missing";
};

const samples: Record<string, string> = {
  "a.go": "// hi\npackage main\n\nfunc main() {\n\tx := `a\nb`\n}\n",
  "a.tsx": "/* two\nlines */\nconst a = `x ${b} <y>`;\nexport const C = () => <p className=\"z\">it's &amp; fine</p>;\n",
  "a.cs": "/// <summary>hi</summary>\npublic class A { string S => $\"{x} \\\"q\\\"\"; }\r\n",
  "a.css": ".a > p { color: red; /* why */ }\n",
  "a.html": "<!-- no -->\n<p class=\"a\">b &lt; c</p>\n<script>let x = '1';</script>\n",
  "a.json": "{ \"a\": [1, true, \"b\"] }\n",
  "a.yml": "a: b # c\nd: |\n  e\n",
  "a.md": "# T\n\n> q\n\n```ts\nlet a;\n```\n",
  "a.sh": "#!/bin/sh\nif [ \"$a\" ]; then echo 'b'; fi # c\n",
  "a.unknown": "for if \"x\"\n",
};

Deno.test("highlighting never changes the code, in any language", () => {
  for (const [file, code] of Object.entries(samples)) eq(joined(code, file), code);
});

Deno.test("a comment over two lines is a comment on both", () => {
  const lines = highlight(samples["a.tsx"], "a.tsx");
  eq(lines[0], [{ text: "/* two", look: "comment" }]);
  eq(lines[1][0], { text: "lines */", look: "comment" });
});

Deno.test("comments, strings and keywords have a look, and code inside a template is plain again", () => {
  eq(look(samples["a.go"], "a.go", "package"), "keyword");
  eq(look(samples["a.go"], "a.go", "main"), undefined);
  eq(look(samples["a.json"], "a.json", "\"b\""), "string");
  eq(look("const s = `a ${name} b`;", "a.ts", "name"), undefined);
});

Deno.test("a file with no grammar is plain", () => {
  eq(languageOf("Dockerfile"), undefined);
  eq(highlight("if x", "a.unknown"), [[{ text: "if x" }]]);
});

Deno.test("in JSX, a quoted attribute is a string and a braced one is code", () => {
  const code = "const a = <A href={to} rel=\"up\">x</A>;";
  eq(look(code, "a.tsx", "{to}"), undefined);
  eq(look(code, "a.tsx", "\"up\""), "string");
});

Deno.test("a fenced block is coloured by a language's name or an extension, and anything else is plain", () => {
  for (const word of ["csharp", "cs", "TypeScript", "js", "yaml", "yml", "sh", "json", "html"]) {
    eq(highlightAs('x = "a string" // y', fenced(word)).flat().map((p) => p.text).join(""), 'x = "a string" // y');
    eq(fenced(word) !== undefined, true);
  }
  eq(highlightAs("// why\nvar x;", fenced("cs"))[0][0].look, "comment");
  eq([undefined, "", "text", "mermaid"].some(fenced), false);
});
