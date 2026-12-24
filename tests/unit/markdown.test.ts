import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import { describe, expect, test } from "vitest";
import { extractBlanks, splitOnBlanks } from "@/core/markdown/blanks";
import { countReachableBlanks } from "@/core/markdown/reachable";
import { parseMarkdown } from "@/core/markdown/remark";
import { codes, loadLesson } from "./helpers";

const typesIn = (source: string) => {
  const types = new Set<string>();
  visit(parseMarkdown(source), (node) => void types.add(node.type));
  return types;
};

describe("ordinary text survives", () => {
  test.each([
    "Open localhost:port in a browser.",
    "Run nginx:latest today.",
    "It listens on port:80 by default.",
    "Meet at 10:30am or 9:15pm.",
    "The ratio a:b[c]{d} is odd.",
    "::before is a CSS selector",
    ":::unknown[Title]\ntext\n:::",
  ])("%j", (source) => {
    expect(toString(parseMarkdown(source))).toBe(source);
  });

  test("links next to a colon still work", () => {
    expect(typesIn("See:docs[here](https://example.com)")).toContain("link");
  });

  test("dollar amounts are not formulas", () => {
    expect(typesIn("It costs $49 now and $50 later.")).not.toContain("inlineMath");
    expect(typesIn("The mass is $$E = mc^2$$ here.")).toContain("inlineMath");
    expect(typesIn("$$\nx^2\n$$")).toContain("math");
  });
});

describe("blanks reach every kind of text", () => {
  const cases: Record<string, string> = {
    paragraph: "HTTP uses {{80}}.",
    list: "- one {{a}}\n- two {{b}}",
    table: "| a | b |\n|---|---|\n| {{80|eighty}} | {{443}} |",
    "inline code": "Run `ping -c {{4}} host`.",
    "code block": "```nginx\nlisten {{80|8080}};\nserver_name {{example.com}};\n```",
    emphasis: "**{{bold}}** and *{{a}}*b",
  };
  test.each(Object.entries(cases))("%s", (_, source) => {
    const extracted = extractBlanks(source);
    expect(extracted.blanks.length).toBeGreaterThan(0);
    expect(countReachableBlanks(extracted)).toBe(extracted.blanks.length);
  });

  test("a table keeps its columns when an answer contains a pipe", () => {
    const { markdown } = extractBlanks(cases.table!);
    let cells = 0;
    visit(parseMarkdown(markdown), "tableCell", () => void cells++);
    expect(cells).toBe(4);
  });

  test("text is split around the blanks", () => {
    const extracted = extractBlanks("a {{x}} b {{y}}");
    expect(splitOnBlanks(extracted.markdown, extracted)).toEqual(["a ", 0, " b ", 1]);
  });
});

describe("lesson checks", () => {
  const png = { "assets/a.png": "x" };
  const page = { "assets/a.html": "<p>hi</p>" };

  test("good content has no problems", async () => {
    const { problems } = await loadLesson(
      [
        "![A packet](assets/a.png)",
        '::html{src="assets/a.html" height=400 title="Demo"}',
        ":::tip[Use `dig`]\nText\n:::",
        ":::details\nMore\n:::",
        "```mermaid\nflowchart LR\n  A --> B\n```",
        "$$2^{32}$$",
        "[Docs](https://example.com) and <mailto:a@b.c>",
        "<!-- a note to self -->",
        "`<div>` in code is fine.",
      ].join("\n\n"),
      { ...png, ...page },
    );
    expect(problems).toEqual([]);
  });

  test.each([
    ["missing-alt", "![](assets/a.png)", png],
    ["missing-asset", "![x](assets/b.png)", {}],
    ["asset-outside-assets", "![x](a.png)", { "a.png": "x" }],
    ["diagram-image", 'Text\n\n```mermaid\nflowchart LR\n  A["<img src=x>"] --> B\n```', {}],
    ["remote-media", "![x](https://example.com/a.png)", {}],
    ["remote-media", "![x](//example.com/a.png)", {}],
    ["wrong-asset-type", "![x](assets/a.html)", page],
    ["image-reference", "![x][ref]\n\n[ref]: assets/a.png", {}],
    ["embed-src", "::html{height=2}", {}],
    ["embed-title", '::html{src="assets/a.html"}', page],
    ["embed-height", '::html{src="assets/a.html" height=big title=t}', page],
    ["raw-html", "Some <b>bold</b> text", {}],
    ["raw-html", "<div>\nblock\n</div>", {}],
    ["unsupported-link", "[x](javascript:alert(1))", {}],
    ["unsupported-link", "[x](../other/lesson.md)", {}],
    ["unknown-directive", ":::warnign\ntext\n:::", {}],
    ["unclosed-block", ":::tip\ntext", {}],
    ["empty-lesson", "", {}],
    ["empty-diagram", "Text\n\n```mermaid\n```", {}],
    ["broken-diagram", "Text\n\n```mermaid\nflowchrt LR\nA-->B\n```", {}],
    ["broken-formula", "Text $$\\frac{1}{2$$", {}],
    ["long-lesson", "word ".repeat(1201), {}],
  ])("%s: %j", async (code, body, extra) => {
    const { problems } = await loadLesson(body, extra);
    expect(codes(problems)).toContain(code);
  });

  test("a near miss gets a suggestion", async () => {
    const missing = await loadLesson("![x](packet.png)", { "assets/packet.png": "x" });
    expect(missing.problems.find(({ code }) => code === "missing-asset")!.fix).toBe(
      "Did you mean `assets/packet.png`?",
    );
    const directive = await loadLesson(":::warnign\ntext\n:::");
    expect(directive.problems[0]!.fix).toBe("Did you mean `:::warning`?");
  });

  test("a broken diagram points at the line inside the block", async () => {
    const { problems } = await loadLesson(
      "Text\n\n```mermaid\nflowchart LR\n  A --> B\n  B --\n```",
    );
    expect(problems[0]).toMatchObject({ code: "broken-diagram", line: 10 });
  });

  test("spaces in asset names can be written as %20", async () => {
    const { problems } = await loadLesson("![x](assets/my%20file.png)", {
      "assets/my file.png": "x",
    });
    expect(problems).toEqual([]);
  });
});

describe("HTML embeds", () => {
  const check = async (html: string) =>
    codes(
      (await loadLesson('::html{src="assets/a.html" title=t}\n\nText', { "assets/a.html": html }))
        .problems,
    );

  test("a self-contained file is fine", async () => {
    expect(
      await check(
        '<style>a{background:url(data:image/png;base64,AA)}</style><svg xmlns="http://www.w3.org/2000/svg"><use href="#a"/></svg><img src="data:image/png;base64,AA" alt=""><script>const from = "x"; draw()</script>',
      ),
    ).toEqual([]);
  });

  test.each([
    '<script>label.textContent = "Packet from " + src + " to " + dst;</script>',
    "<script>\nfor (let i = 0; i<n; i++) { const data = rows[i]; }\n</script>",
    '<script>export const name = "x";</script>',
  ])("ordinary code is fine: %s", async (html) => {
    expect(await check(html)).toEqual([]);
  });

  test.each([
    "<script type=module>\n  import 'https://esm.sh/x';\n</script>",
    '<script>import("https://esm.sh/x")</script>',
    '<script src="https://cdn.example.com/x.js"></script>',
    '<link rel="stylesheet" href="style.css">',
    "<img src=packet.png>",
    '<a href="https://example.com">x</a>',
    "<style>@import 'x.css';</style>",
    "<style>a{background:url(x.png)}</style>",
    '<script>fetch("/x")</script>',
    '<script type=module>import x from "https://esm.sh/x"</script>',
  ])("reports %s", async (html) => {
    expect(await check(html)).toEqual(["embed-external"]);
  });

  test("reports storage, which throws inside the sandbox", async () => {
    expect(await check("<script>localStorage.x = 1</script>")).toEqual(["embed-storage"]);
  });
});
