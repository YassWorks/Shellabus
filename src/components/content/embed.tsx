"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { readToken, tokenAsHex } from "@/components/theme-tokens";
import { useHtmlFile } from "@/storage/assets";
import { useCourse } from "./course-context";
import { embedDocument, isThemed } from "./embed-document";

const DEFAULT_HEIGHT = 320;
const MIN_HEIGHT = 40;
const MAX_HEIGHT = 1600;

const COLOR_TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--muted",
  "--muted-foreground",
  "--primary",
  "--primary-foreground",
  "--border",
  "--success",
  "--warning",
  "--destructive",
];

/** The variables an embed can use to match the app. Web fonts cannot cross into the sandbox. */
function embedTokens(): Record<string, string> {
  return {
    ...Object.fromEntries(COLOR_TOKENS.map((name) => [name, tokenAsHex(name)])),
    "--radius": readToken("--radius"),
    "--font-sans": "ui-sans-serif, system-ui, sans-serif",
    "--font-mono": "ui-monospace, Consolas, monospace",
  };
}

/** An HTML file from the course, locked in a sandbox without network, storage or page access. */
export function Embed({ src, height, title }: { src?: string; height?: string; title?: string }) {
  const file = useHtmlFile(useCourse(), src);
  const html = file.status === "ready" ? file.value : undefined;
  const document = useMemo(() => html && embedDocument(html, embedTokens()), [html]);

  const frame = useRef<HTMLIFrameElement>(null);
  const [measured, setMeasured] = useState<number>();
  useEffect(() => {
    const onMessage = ({ source, data }: MessageEvent<{ embedHeight?: unknown } | null>) => {
      if (!frame.current || source !== frame.current.contentWindow) return;
      const value = Number(data?.embedHeight);
      if (value > 0) setMeasured(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.ceil(value))));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (file.status === "missing") {
    return <p className="my-6 text-muted-foreground">This interactive part is missing: {src}</p>;
  }
  const themed = html === undefined || isThemed(html);
  return (
    <iframe
      ref={frame}
      title={title ?? "Interactive content"}
      sandbox="allow-scripts"
      srcDoc={document}
      style={{
        height: measured ?? (Number(height) || DEFAULT_HEIGHT),
        // Without a theme the file gets the plain canvas a browser would give it.
        colorScheme: themed ? "dark" : "light",
        background: themed ? undefined : "Canvas",
      }}
      className={`my-6 block w-full rounded-lg border ${themed ? "bg-card" : ""}`}
    />
  );
}
