import { SKIP, visit } from "unist-util-visit";
import { splitOnBlanks, type BlankText } from "./blanks";
import { parseMarkdown } from "./remark";

/** How many blanks end up in rendered text or code, where the app can place an input. */
export function countReachableBlanks(extracted: BlankText): number {
  let count = 0;
  visit(parseMarkdown(extracted.markdown), (node) => {
    // An input inside a link would open the link when pressed.
    if (node.type === "link" || node.type === "linkReference") return SKIP;
    const isText = node.type === "text" || node.type === "inlineCode";
    const isCode = node.type === "code" && node.lang !== "mermaid";
    if (!isText && !isCode) return;
    count += splitOnBlanks(node.value, extracted).filter((part) => typeof part === "number").length;
  });
  return count;
}
