"use client";

import { useEffect, useId, useState } from "react";
import { readToken, tokenAsHex } from "@/components/theme-tokens";
import { CodeBlock } from "./code-block";

type Mermaid = (typeof import("mermaid"))["default"];
let loading: Promise<Mermaid> | undefined;

/** Loads mermaid once, dressed in the theme. It cannot read `oklch()`, so colors go in as hex. */
function loadMermaid(): Promise<Mermaid> {
  loading ??= import("mermaid").then(({ default: mermaid }) => {
    const background = tokenAsHex("--background");
    const foreground = tokenAsHex("--foreground");
    const surface = tokenAsHex("--card");
    const raised = tokenAsHex("--muted");
    const line = tokenAsHex("--muted-foreground");
    const fontFamily = getComputedStyle(document.body).fontFamily;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      theme: "base",
      fontFamily,
      // Narrow spacing keeps a conversation between four machines readable in half a screen.
      sequence: { width: 110, actorMargin: 28, diagramMarginX: 8, mirrorActors: false },
      themeVariables: {
        darkMode: readToken("color-scheme") !== "light",
        fontFamily,
        fontSize: "16px",
        background,
        primaryColor: raised,
        primaryTextColor: foreground,
        primaryBorderColor: line,
        secondaryColor: surface,
        secondaryTextColor: foreground,
        secondaryBorderColor: line,
        tertiaryColor: surface,
        tertiaryTextColor: foreground,
        tertiaryBorderColor: line,
        lineColor: line,
        textColor: foreground,
        mainBkg: raised,
        nodeBorder: line,
        clusterBkg: surface,
        clusterBorder: line,
        titleColor: foreground,
        edgeLabelBackground: background,
        actorBkg: raised,
        actorBorder: line,
        actorTextColor: foreground,
        actorLineColor: line,
        signalColor: foreground,
        signalTextColor: foreground,
        labelBoxBkgColor: raised,
        labelBoxBorderColor: line,
        labelTextColor: foreground,
        loopTextColor: foreground,
        noteBkgColor: surface,
        noteBorderColor: line,
        noteTextColor: foreground,
        activationBkgColor: raised,
        activationBorderColor: line,
      },
    });
    return mermaid;
  });
  return loading;
}

const textIn = (node: Node): string =>
  node instanceof Text ? node.data : [...node.childNodes].map(textIn).join(" ");

/**
 * Opens links in a new tab, like everywhere in a lesson, and names a drawing after the labels in
 * it, unless its author gave it a title with `accTitle`.
 */
function finished(svg: string): string {
  const box = document.createElement("div");
  box.innerHTML = svg;
  for (const link of box.querySelectorAll("a")) {
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  }
  const drawing = box.querySelector("svg");
  if (drawing && !drawing.querySelector(":scope > title")) {
    const labels = [...drawing.querySelectorAll("text, foreignObject")]
      .map((label) => textIn(label).replace(/\s+/g, " ").trim())
      .filter(Boolean);
    drawing.setAttribute("aria-label", `Diagram with: ${[...new Set(labels)].join(", ")}`);
  }
  return box.innerHTML;
}

type Drawing = { source: string; svg?: string; width?: number };

export function Diagram({ source }: { source: string }) {
  const id = `diagram-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [drawing, setDrawing] = useState<Drawing>();

  useEffect(() => {
    let current = true;
    loadMermaid()
      .then((mermaid) => mermaid.render(id, source))
      .then(
        ({ svg }) => {
          const width = Number(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/.exec(svg)?.[1]);
          if (current) setDrawing({ source, svg: finished(svg), width: width || undefined });
        },
        () => {
          if (current) setDrawing({ source });
        },
      );
    return () => {
      current = false;
    };
  }, [id, source]);

  if (drawing?.source !== source) {
    return <div className="diagram min-h-40 animate-pulse" role="status" aria-label="Drawing" />;
  }
  if (!drawing.svg) {
    return (
      <div className="my-6">
        <p className="mb-2 text-muted-foreground">
          This diagram could not be drawn. This is what it describes:
        </p>
        <CodeBlock code={source} />
      </div>
    );
  }
  return (
    <div className="diagram" dir="ltr" tabIndex={0} role="group" aria-label="Diagram">
      <div
        // A wide diagram shrinks a little on small screens, then scrolls instead of going tiny.
        style={{ maxWidth: drawing.width, minWidth: drawing.width && drawing.width * 0.72 }}
        dangerouslySetInnerHTML={{ __html: drawing.svg }}
      />
    </div>
  );
}
