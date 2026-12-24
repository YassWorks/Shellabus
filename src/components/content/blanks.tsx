"use client";

import type { ElementContent, Root } from "hast";
import { createContext, Fragment, use, type ReactNode } from "react";
import { visit } from "unist-util-visit";
import { splitOnBlanks, type BlankText } from "@/core/markdown/blanks";

type Extraction = Pick<BlankText, "firstToken" | "blanks">;

export interface BlankSlots extends Extraction {
  render(index: number): ReactNode;
}

/** Set around markdown that contains blanks. */
export const BlankSlotsContext = createContext<BlankSlots | null>(null);

/** Text in which each blank token is replaced by its input. */
export function TextWithBlanks({ text }: { text: string }) {
  const slots = use(BlankSlotsContext);
  if (!slots) return text;
  return splitOnBlanks(text, slots).map((part, i) =>
    typeof part === "string" ? part : <Fragment key={i}>{slots.render(part)}</Fragment>,
  );
}

/** Wraps text that holds blank tokens in a `blank-text` element, which the app maps to inputs. */
export function rehypeBlanks({ firstToken, blanks }: Extraction) {
  return (tree: Root) => {
    visit(tree, "element", (element) => {
      if (element.tagName === "pre" || element.tagName === "blank-text") return "skip";
      element.children = element.children.map((child): ElementContent => {
        if (child.type !== "text") return child;
        const hasBlank = splitOnBlanks(child.value, { firstToken, blanks }).some(
          (part) => typeof part === "number",
        );
        return hasBlank
          ? { type: "element", tagName: "blank-text", properties: {}, children: [child] }
          : child;
      });
    });
  };
}
