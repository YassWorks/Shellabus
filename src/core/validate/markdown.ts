import type { Html, Image, Link, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import { CALLOUTS, LINK_PROTOCOL, parseMarkdown } from "../markdown/remark";
import { closest } from "../suggest";
import { checkAsset } from "./assets";
import type { Report } from "./report";

interface Options {
  file: string;
  /** The line in the file for a line in the markdown. */
  toLine(line: number): number | undefined;
}

/** Reports everything in a markdown text that would look wrong in the app. */
export function checkMarkdown(
  report: Report,
  source: string,
  { file, toLine }: Options,
): { words: number; isEmpty: boolean } {
  const at = (node: RootContent) => ({ file, line: toLine(node.position!.start.line) });
  const tree = parseMarkdown(source);
  let words = 0;

  visit(tree, (node) => {
    switch (node.type) {
      case "text":
      case "inlineCode":
        words += countWords(node.value);
        return;
      case "image":
        checkImage(report, node, at(node));
        return;
      case "imageReference":
        report.add(
          "error",
          "image-reference",
          at(node),
          "This image uses a reference, which courses do not support.",
          "Write the path in place: `![Alt text](assets/picture.png)`.",
        );
        return;
      case "link":
        checkLink(report, node, at(node));
        return;
      case "html":
        checkRawHtml(report, node, at(node));
        return;
      case "code":
        if (node.lang === "mermaid") {
          report.snippets.push({ kind: "diagram", source: node.value, ...at(node) });
          if (/<img\b|\bimg:/i.test(node.value)) {
            report.add(
              "warning",
              "diagram-image",
              at(node),
              "This diagram holds a picture, and diagrams cannot load any.",
              "Put the picture in the lesson with `![Alt text](assets/picture.png)`.",
            );
          }
        }
        return;
      case "math":
      case "inlineMath":
        report.snippets.push({ kind: "formula", source: node.value, ...at(node) });
        return;
      case "leafDirective":
        checkEmbed(report, node.attributes ?? {}, at(node));
        return;
      case "containerDirective": {
        const end = source.slice(node.position!.start.offset, node.position!.end.offset);
        if (!/\n[ \t]*:{3,}[ \t]*$/.test(end)) {
          report.add(
            "warning",
            "unclosed-block",
            at(node),
            `This \`:::${node.name}\` block is never closed, so it swallows the rest of the text.`,
            "Add a line with `:::` after it.",
          );
        }
        return;
      }
      case "paragraph":
        if (node.data?.unknownDirective !== undefined) {
          checkUnknownDirective(report, node.data.unknownDirective, toString(node), at(node));
        }
    }
  });
  return { words, isEmpty: tree.children.every(({ type }) => type === "yaml") };
}

type Where = { file: string; line?: number };

function checkImage(report: Report, { url, alt }: Image, where: Where) {
  checkAsset(report, url, "image", where);
  if (!alt?.trim()) {
    report.add(
      "warning",
      "missing-alt",
      where,
      `The image \`${url}\` has no alt text.`,
      "Describe what it shows: `![A packet with two addresses](assets/packet.png)`.",
    );
  }
}

function checkLink(report: Report, { url }: Link, where: Where) {
  if (LINK_PROTOCOL.test(url)) return;
  report.add(
    "warning",
    "unsupported-link",
    where,
    `The link to \`${url}\` will not work.`,
    "Links must start with `https://`, `http://` or `mailto:`.",
  );
}

function checkRawHtml(report: Report, { value }: Html, where: Where) {
  if (/^<!--[\s\S]*-->$/.test(value.trim()) || value.startsWith("</")) return;
  report.add(
    "warning",
    "raw-html",
    where,
    `HTML such as \`${value.split("\n")[0]!.slice(0, 60)}\` is not shown in lessons.`,
    'Use markdown, wrap it in backticks to show it as code, or use `::html{src="assets/file.html"}`.',
  );
}

function checkEmbed(
  report: Report,
  { src, height, title }: Record<string, string | null | undefined>,
  where: Where,
) {
  if (!src) {
    report.add(
      "error",
      "embed-src",
      where,
      "This embed has no `src`.",
      'Write `::html{src="assets/file.html" height=400 title="What it shows"}`.',
    );
    return;
  }
  checkAsset(report, src, "html", where);
  if (height && !/^\d+$/.test(height)) {
    report.add(
      "warning",
      "embed-height",
      where,
      `\`height=${height}\` is not a number of pixels.`,
      "Write digits only, such as `height=400`.",
    );
  }
  if (!title?.trim()) {
    report.add(
      "warning",
      "embed-title",
      where,
      "This embed has no `title`, which screen readers need.",
      'Add one, such as `title="Subnet explorer"`.',
    );
  }
}

function checkUnknownDirective(report: Report, name: string, source: string, where: Where) {
  const known = [...CALLOUTS, "html"];
  const isBlock = source.startsWith(":::");
  const match = closest(name, known);
  const suggestion = match === "html" ? "::html" : `:::${match}`;
  report.add(
    "warning",
    "unknown-directive",
    where,
    `\`${isBlock ? ":::" : "::"}${name}\` means nothing here and is shown as plain text.`,
    match
      ? `Did you mean \`${suggestion}\`?`
      : "Use `:::tip`, `:::warning`, `:::example`, `:::details` or `::html`.",
  );
}

const countWords = (text: string) =>
  text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
