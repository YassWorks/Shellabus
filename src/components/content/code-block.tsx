"use client";

import { Check, Copy } from "lucide-react";
import { use, useEffect, useState } from "react";
import type { ThemedToken } from "shiki/core";
import { Button } from "@/components/ui/button";
import { splitOnBlanks } from "@/core/markdown/blanks";
import { BlankSlotsContext, type BlankSlots } from "./blanks";

type Token = Pick<ThemedToken, "content" | "color">;

export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const slots = use(BlankSlotsContext);
  const plain: Token[][] = code.split("\n").map((content) => [{ content }]);
  const lines = useHighlight(code, language) ?? plain;
  return (
    <div className="code-block group/code">
      <pre dir="ltr" tabIndex={0} aria-label={language ? `${language} code` : "Code"}>
        <code>
          {lines.map((line, i) => (
            <span key={i}>
              {piecesOf(line, slots).map(({ column, part, color }) => (
                <span key={column} style={{ color }}>
                  {typeof part === "string" ? part : slots!.render(part)}
                </span>
              ))}
              {i < lines.length - 1 && "\n"}
            </span>
          ))}
        </code>
      </pre>
      {!slots && <CopyButton code={code} />}
    </div>
  );
}

/** Text and blanks by column. As a key, it keeps an input and its focus when the colors arrive. */
function piecesOf(line: Token[], slots: BlankSlots | null) {
  let column = 0;
  return line.flatMap(({ content, color }) =>
    (slots ? splitOnBlanks(content, slots) : [content]).map((part) => {
      const piece = { column, part, color };
      column += typeof part === "string" ? part.length : 1;
      return piece;
    }),
  );
}

function useHighlight(code: string, language?: string): Token[][] | undefined {
  const [result, setResult] = useState<{ code: string; lines?: ThemedToken[][] }>();
  useEffect(() => {
    if (!language) return;
    let current = true;
    void import("./highlight")
      .then(({ highlight }) => highlight(code, language))
      .then((lines) => current && setResult({ code, lines }));
    return () => {
      current = false;
    };
  }, [code, language]);
  return result?.code === code ? result.lines : undefined;
}

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      variant="ghost"
      size="icon"
      className="absolute end-1.5 top-1.5 bg-card text-muted-foreground"
      aria-label={copied ? "Copied" : "Copy code"}
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
      }}
    >
      {copied ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}
