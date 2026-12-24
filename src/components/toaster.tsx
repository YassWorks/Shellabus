"use client";

import { CircleCheck, OctagonX, TriangleAlert } from "lucide-react";
import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

const style = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--border)",
  "--border-radius": "var(--radius)",
  fontFamily: "inherit",
} as CSSProperties;

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      style={style}
      offset="max(1.5rem, env(safe-area-inset-bottom))"
      icons={{
        success: <CircleCheck className="size-4 text-success" />,
        warning: <TriangleAlert className="size-4 text-warning" />,
        error: <OctagonX className="size-4 text-destructive" />,
      }}
    />
  );
}
