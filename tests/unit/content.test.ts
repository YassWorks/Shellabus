import type { Root } from "hast";
import { describe, expect, test } from "vitest";
import { rehypeBlanks } from "@/components/content/blanks";
import { embedDocument, isThemed } from "@/components/content/embed-document";
import { extractBlanks } from "@/core/markdown/blanks";

describe("blanks in rendered markdown", () => {
  const { markdown, ...extraction } = extractBlanks("Port {{80}} and `{{443}}`.");
  const [before, code, after] = markdown.split("`");
  const paragraph = (): Root => ({
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [
          { type: "text", value: before! },
          {
            type: "element",
            tagName: "code",
            properties: {},
            children: [{ type: "text", value: code! }],
          },
          { type: "text", value: after! },
        ],
      },
    ],
  });

  test("text with a blank is wrapped once, other text is left alone", () => {
    const tree = paragraph();
    rehypeBlanks(extraction)(tree);
    const wrap = (value: string) => ({
      type: "element",
      tagName: "blank-text",
      properties: {},
      children: [{ type: "text", value }],
    });
    expect(tree.children[0]).toMatchObject({
      children: [
        wrap(before!),
        { tagName: "code", children: [wrap(code!)] },
        { type: "text", value: "." },
      ],
    });
  });
});

describe("embed document", () => {
  const tokens = { "--primary": "#eeeeee" };

  test("the policy comes before anything the file contains", () => {
    const html = embedDocument("<!DOCTYPE html><script>go()</script>", tokens);
    expect(html.indexOf("Content-Security-Policy")).toBeLessThan(html.indexOf("go()"));
    expect(html.match(/<!doctype/gi)).toHaveLength(1);
    expect(html).toContain("default-src 'none'");
  });

  test("a file that uses the app's variables gets them", () => {
    const html = embedDocument("<style>p { color: var(--primary) }</style>", tokens);
    expect(html).toContain("--primary: #eeeeee;");
    expect(html).toContain("color-scheme: dark");
  });

  test("any other file keeps its own look", () => {
    const html = embedDocument("<p>--primary is only text here</p>", tokens);
    expect(isThemed(html)).toBe(false);
    expect(html).not.toContain("#eeeeee");
    expect(html).not.toContain("<style>");
  });
});
