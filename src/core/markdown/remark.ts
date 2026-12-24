import type { Paragraph, Root, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkDirective from "remark-directive";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified, type PluggableList, type Processor } from "unified";
import { visit } from "unist-util-visit";

type ContainerDirective = Extract<RootContent, { type: "containerDirective" }>;
type LeafDirective = Extract<RootContent, { type: "leafDirective" }>;

export const CALLOUTS = ["tip", "warning", "example", "details"] as const;
export type CalloutKind = (typeof CALLOUTS)[number];

export const isCallout = (name: string): name is CalloutKind =>
  (CALLOUTS as readonly string[]).includes(name);

/** Protocols a link may use. Anything else is shown as plain text. */
export const LINK_PROTOCOL = /^(https?:|mailto:)/i;

/** Set on a directive that is not part of the course format. */
declare module "mdast" {
  interface ParagraphData {
    unknownDirective?: string;
  }
}

/**
 * `remark-directive` without its inline form. Inline directives swallow ordinary text such as
 * `localhost:port` and `nginx:latest`, and the course format has none.
 */
function remarkBlockDirective(this: Processor) {
  (remarkDirective as (this: Processor) => void).call(this);
  const extension = this.data().micromarkExtensions?.at(-1);
  if (extension) delete extension.text;
}

/** Marks callouts and embeds for rendering and turns every other directive back into its source. */
function remarkCourseDirectives() {
  return (tree: Root, file: { toString(): string }) => {
    const source = file.toString();
    visit(tree, (node, index, parent) => {
      if (node.type !== "containerDirective" && node.type !== "leafDirective") return;
      if (node.type === "containerDirective" && isCallout(node.name)) {
        markCallout(node);
        return;
      }
      if (node.type === "leafDirective" && node.name === "html") {
        markEmbed(node);
        return;
      }
      const raw = source.slice(node.position!.start.offset, node.position!.end.offset);
      const paragraph: Paragraph = {
        type: "paragraph",
        children: [{ type: "text", value: raw }],
        position: node.position,
        data: { unknownDirective: node.name },
      };
      parent!.children[index!] = paragraph as never;
      return index! + 1;
    });
  };
}

function markCallout(node: ContainerDirective) {
  const [first] = node.children;
  let title: string | undefined;
  if (first?.type === "paragraph" && first.data?.directiveLabel) {
    title = toString(first);
    node.children.shift();
  }
  renderAs(node, "callout", { kind: node.name, title });
}

function markEmbed(node: LeafDirective) {
  const { src, height, title } = node.attributes ?? {};
  renderAs(node, "html-embed", { src, height, title });
  node.children = [];
}

/** Tells the HTML step which element to create. The app maps the element to a component. */
function renderAs(
  node: ContainerDirective | LeafDirective,
  hName: string,
  hProperties: Record<string, string | null | undefined>,
) {
  node.data = { hName, hProperties } as typeof node.data;
}

/** The one definition of course markdown, shared by the app and the validator. */
export const remarkPlugins: PluggableList = [
  [remarkFrontmatter, ["yaml"]],
  remarkGfm,
  [remarkMath, { singleDollarTextMath: false }],
  remarkBlockDirective,
  remarkCourseDirectives,
];

const processor = unified().use(remarkParse).use(remarkPlugins);

export function parseMarkdown(source: string): Root {
  return processor.runSync(processor.parse(source), source) as Root;
}
